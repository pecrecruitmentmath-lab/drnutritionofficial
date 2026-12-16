import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  PhoneCall,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings,
  UserCheck,
} from 'lucide-react';
import type {
  SupportMessage,
  SupportSettings,
  SupportThread,
  UserProfile,
} from '../types';
import {
  formatWhatsAppUrl,
  markSupportThreadRead,
  saveSupportSettings,
  sendLiveChatMessage,
  subscribeThreadMessages,
  updateSupportThreadStatus,
} from '../lib/academyService';

interface AdminLiveChatPanelProps {
  adminUser: UserProfile;
  threads: SupportThread[];
  clients: UserProfile[];
  supportSettings: SupportSettings;
  initialThreadId?: string | null;
  onStatusBanner: (msg: string) => void;
  onInspectClient: (client: UserProfile) => void;
}

type ThreadFilter = 'all' | 'unread' | 'open' | 'resolved';

const QUICK_REPLIES = [
  'Hello! How can I assist you with Dr Nutrition Academy today?',
  'Your payment has been verified and your course is now unlocked in your portal.',
  'Feel free to reach us on WhatsApp as well if you need a quick voice call.',
];

function formatTime(ts: unknown): string {
  if (!ts || typeof ts !== 'object') return '';
  const maybe = ts as { toDate?: () => Date };
  if (typeof maybe.toDate !== 'function') return '';
  return maybe.toDate().toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminLiveChatPanel({
  adminUser,
  threads,
  clients,
  supportSettings,
  initialThreadId,
  onStatusBanner,
  onInspectClient,
}: AdminLiveChatPanelProps) {
  const [filter, setFilter] = useState<ThreadFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(
    initialThreadId || threads[0]?.id || null
  );
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [replyDraft, setReplyDraft] = useState('');
  const [sending, setSending] = useState(false);

  // WhatsApp & Support Settings editor
  const [showSettings, setShowSettings] = useState(!supportSettings.whatsappNumber);
  const [waNumber, setWaNumber] = useState(supportSettings.whatsappNumber);
  const [waMessage, setWaMessage] = useState(supportSettings.whatsappMessage);
  const [supportHours, setSupportHours] = useState(supportSettings.supportHours);
  const [liveChatEnabled, setLiveChatEnabled] = useState(supportSettings.liveChatEnabled);
  const [savingSettings, setSavingSettings] = useState(false);

  // Quick start chat with existing client
  const [startClientUid, setStartClientUid] = useState('');

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setWaNumber(supportSettings.whatsappNumber);
    setWaMessage(supportSettings.whatsappMessage);
    setSupportHours(supportSettings.supportHours);
    setLiveChatEnabled(supportSettings.liveChatEnabled);
  }, [supportSettings]);

  useEffect(() => {
    if (initialThreadId) {
      setSelectedThreadId(initialThreadId);
    }
  }, [initialThreadId]);

  useEffect(() => {
    if (!selectedThreadId && threads.length > 0) {
      setSelectedThreadId(threads[0].id);
    }
  }, [selectedThreadId, threads]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((t) => {
      if (filter === 'unread' && t.unreadByAdmin <= 0) return false;
      if (filter === 'open' && t.status !== 'open') return false;
      if (filter === 'resolved' && t.status !== 'resolved') return false;
      if (!q) return true;
      return (
        t.userName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q) ||
        t.topic.toLowerCase().includes(q) ||
        t.lastMessageText.toLowerCase().includes(q)
      );
    });
  }, [threads, filter, searchQuery]);

  const selectedThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) || null,
    [threads, selectedThreadId]
  );

  const selectedClientProfile = useMemo(() => {
    const targetUid = selectedThread?.userId || selectedThreadId;
    if (!targetUid) return null;
    return clients.find((c) => c.uid === targetUid) || null;
  }, [clients, selectedThread, selectedThreadId]);

  // Subscribe to messages for active thread
  useEffect(() => {
    if (!selectedThreadId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeThreadMessages(selectedThreadId, (items) => {
      setMessages(items);
    });
    return () => unsub();
  }, [selectedThreadId]);

  // Clear admin unread count when inspecting a thread
  useEffect(() => {
    if (selectedThread && selectedThread.unreadByAdmin > 0) {
      markSupportThreadRead(selectedThread.id, 'admin').catch(() => {});
    }
  }, [selectedThread]);

  useEffect(() => {
    if (messages.length > 0) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveSupportSettings(
        {
          whatsappNumber: waNumber,
          whatsappMessage: waMessage,
          supportHours,
          liveChatEnabled,
        },
        adminUser.email
      );
      onStatusBanner('Saved WhatsApp & Live Chat support settings.');
      setShowSettings(false);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendReply = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = replyDraft.trim();
    if (!text || sending) return;

    const targetProfile = selectedClientProfile || (selectedThread ? {
      uid: selectedThread.userId,
      displayName: selectedThread.userName,
      email: selectedThread.userEmail,
      phone: selectedThread.userPhone || '',
    } : null);

    if (!targetProfile) return;

    setSending(true);
    setReplyDraft('');
    try {
      await sendLiveChatMessage({
        threadOwner: targetProfile,
        senderId: adminUser.uid,
        senderName: adminUser.displayName,
        senderRole: 'admin',
        text,
        topic: selectedThread?.topic || 'Direct Support from Dr Nutrition',
      });
    } catch (err) {
      setReplyDraft(text);
      onStatusBanner(err instanceof Error ? err.message : 'Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  const previewWaUrl = formatWhatsAppUrl(waNumber, waMessage);
  const clientWaUrl = formatWhatsAppUrl(
    selectedClientProfile?.phone || selectedThread?.userPhone || '',
    `Hello ${selectedClientProfile?.displayName || selectedThread?.userName || ''}, this is Dr Nutrition Academy.`
  );

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#15201B]">
            Live Web Chat &amp; WhatsApp Desk
          </h2>
          <p className="text-xs text-[#52635A] mt-1">
            Respond to website learners in real time and manage your official WhatsApp support channel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {previewWaUrl && (
            <a
              href={previewWaUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#ECF6EF] border border-[#BBD4C3] text-[#1F5A37] text-xs font-semibold rounded-xl hover:bg-[#DCEFE2]"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Test WhatsApp Link</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setShowSettings((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-[#DCE7DF] text-[#15201B] text-xs font-semibold rounded-xl hover:bg-[#F3F9F5] cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-[#2E7D4F]" />
            <span>{showSettings ? 'Hide Channel Settings' : 'WhatsApp & Hours Settings'}</span>
          </button>
        </div>
      </div>

      {/* WhatsApp & Support Configuration Panel */}
      {showSettings && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-[#DCE7DF] rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#ECF2EE] pb-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#15201B]">
                WhatsApp Business &amp; Live Chat Settings
              </h3>
              <p className="text-[11px] text-[#52635A]">
                Adding your WhatsApp number enables 1-click WhatsApp chat across the entire website.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#15201B] cursor-pointer">
              <input
                type="checkbox"
                checked={liveChatEnabled}
                onChange={(e) => setLiveChatEnabled(e.target.checked)}
                className="accent-[#2E7D4F]"
              />
              <span>Web Live Chat Active</span>
            </label>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="text-xs font-semibold text-[#15201B] space-y-1">
              <span>WhatsApp Number (with country code)</span>
              <input
                type="tel"
                maxLength={30}
                value={waNumber}
                onChange={(e) => setWaNumber(e.target.value)}
                placeholder="e.g. +92 300 1234567"
                className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm font-mono"
              />
            </label>
            <label className="text-xs font-semibold text-[#15201B] space-y-1">
              <span>Displayed Support Hours</span>
              <input
                type="text"
                maxLength={120}
                value={supportHours}
                onChange={(e) => setSupportHours(e.target.value)}
                placeholder="Mon–Sat · 9:00 AM – 8:00 PM"
                className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
              />
            </label>
            <label className="text-xs font-semibold text-[#15201B] space-y-1 sm:col-span-2 lg:col-span-1">
              <span>Pre-filled WhatsApp Greeting</span>
              <input
                type="text"
                maxLength={300}
                value={waMessage}
                onChange={(e) => setWaMessage(e.target.value)}
                placeholder="Hello Dr Nutrition Academy..."
                className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-sm"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2E7D4F] text-white text-xs font-semibold rounded-xl hover:bg-[#1F5A37] disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingSettings ? 'Saving...' : 'Save Support Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Inbox Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Threads List */}
        <div className="lg:col-span-5 bg-white border border-[#DCE7DF] rounded-2xl flex flex-col overflow-hidden min-h-[520px] max-h-[680px]">
          <div className="p-4 border-b border-[#ECF2EE] space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#52635A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-9 pr-3 py-2 bg-[#FAFDFB] border border-[#C8D8CD] rounded-xl text-xs"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#ECF6EF] border border-[#DCE7DF] rounded-xl">
              {(['all', 'unread', 'open', 'resolved'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`flex-1 py-1.5 text-[11px] font-semibold rounded-lg capitalize cursor-pointer ${
                    filter === tab ? 'bg-white text-[#1F5A37] shadow-sm' : 'text-[#52635A]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Start Chat with Client Selector */}
            {clients.length > 0 && (
              <div className="flex items-center gap-2 pt-1">
                <select
                  aria-label="Start conversation with registered client"
                  value={startClientUid}
                  onChange={(e) => {
                    const uid = e.target.value;
                    setStartClientUid(uid);
                    if (uid) setSelectedThreadId(uid);
                  }}
                  className="flex-1 px-2.5 py-1.5 border border-[#DCE7DF] rounded-lg text-xs bg-white"
                >
                  <option value="">Message any registered client...</option>
                  {clients.map((c) => (
                    <option key={c.uid} value={c.uid}>
                      {c.displayName} ({c.email})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#ECF2EE]">
            {filteredThreads.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#52635A]">
                No live chat threads match this filter yet.
              </div>
            ) : (
              filteredThreads.map((t) => {
                const active = t.id === selectedThreadId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedThreadId(t.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      active ? 'bg-[#ECF6EF]' : 'hover:bg-[#FAFDFB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-[#15201B] truncate">
                        {t.userName}
                      </span>
                      <span className="text-[10px] font-mono tabular-nums text-[#52635A] shrink-0">
                        {formatTime(t.updatedAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-[11px] text-[#2E7D4F] font-medium truncate">
                        {t.topic}
                      </span>
                      {t.unreadByAdmin > 0 && (
                        <span className="font-mono tabular-nums px-1.5 py-0.5 bg-[#2E7D4F] text-white rounded text-[10px] font-semibold shrink-0">
                          {t.unreadByAdmin} new
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <p className="text-xs text-[#52635A] truncate">
                        {t.lastMessageSenderRole === 'admin' ? 'You: ' : ''}
                        {t.lastMessageText}
                      </p>
                      <span
                        className={`text-[10px] font-mono uppercase shrink-0 ${
                          t.status === 'resolved' ? 'text-[#52635A]' : 'text-[#1F5A37]'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Conversation Panel */}
        <div className="lg:col-span-7 bg-white border border-[#DCE7DF] rounded-2xl flex flex-col overflow-hidden min-h-[520px] max-h-[680px]">
          {!selectedThread && !selectedClientProfile ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <MessageSquare className="w-8 h-8 text-[#BBD4C3] mb-3" />
              <p className="font-display text-base font-semibold text-[#15201B]">
                Select a Client Conversation
              </p>
              <p className="text-xs text-[#52635A] max-w-sm mt-1">
                Choose any live chat thread from the left or pick a client from the dropdown to reply in real time.
              </p>
            </div>
          ) : (
            <>
              {/* Conversation Header */}
              <div className="px-5 py-4 border-b border-[#ECF2EE] flex flex-wrap items-center justify-between gap-3 bg-[#F8FBF9]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base font-semibold text-[#15201B] truncate">
                      {selectedThread?.userName || selectedClientProfile?.displayName}
                    </h3>
                    <span className="text-[11px] font-mono text-[#52635A] truncate">
                      {selectedThread?.userEmail || selectedClientProfile?.email}
                    </span>
                  </div>
                  <p className="text-xs text-[#2E7D4F] font-medium mt-0.5 truncate">
                    {selectedThread?.topic || 'New Conversation with Client'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {clientWaUrl && (
                    <a
                      href={clientWaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#1F7A4C] text-white text-xs font-semibold rounded-lg hover:bg-[#165C39]"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>WhatsApp Client</span>
                    </a>
                  )}
                  {selectedClientProfile && (
                    <button
                      type="button"
                      onClick={() => onInspectClient(selectedClientProfile)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#DCE7DF] text-[#15201B] text-xs font-semibold rounded-lg hover:bg-[#ECF6EF] cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-[#2E7D4F]" />
                      <span>Client Profile</span>
                    </button>
                  )}
                  {selectedThread && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSupportThreadStatus(
                          selectedThread.id,
                          selectedThread.status === 'resolved' ? 'open' : 'resolved'
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#ECF6EF] text-[#1F5A37] text-xs font-semibold rounded-lg hover:bg-[#2E7D4F] hover:text-white transition-colors cursor-pointer"
                    >
                      {selectedThread.status === 'resolved' ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reopen</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Resolved</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Transcript */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#FAFDFB]">
                {messages.length === 0 ? (
                  <div className="text-center py-10 text-xs text-[#52635A]">
                    No messages in this thread yet. Send the first message below.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isAdminMsg = msg.senderRole === 'admin';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isAdminMsg ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                            isAdminMsg
                              ? 'bg-[#2E7D4F] text-white rounded-br-sm'
                              : 'bg-white border border-[#DCE7DF] text-[#15201B] rounded-bl-sm'
                          }`}
                        >
                          <div
                            className={`text-[10px] font-semibold mb-0.5 ${
                              isAdminMsg ? 'text-[#CBE8D5]' : 'text-[#1F5A37]'
                            }`}
                          >
                            {msg.senderName} {isAdminMsg ? '· Admin' : '· Client'}
                          </div>
                          <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                        </div>
                        <span className="text-[10px] font-mono tabular-nums text-[#52635A] mt-1 px-1">
                          {formatTime(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={scrollEndRef} />
              </div>

              {/* Quick Snippets & Reply Form */}
              <div className="p-4 bg-white border-t border-[#DCE7DF] space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_REPLIES.map((snippet) => (
                    <button
                      key={snippet}
                      type="button"
                      onClick={() => setReplyDraft(snippet)}
                      className="px-2.5 py-1 bg-[#F3F9F5] border border-[#DCE7DF] text-[#1F5A37] text-[11px] font-medium rounded-lg hover:bg-[#ECF6EF] truncate max-w-full cursor-pointer"
                    >
                      {snippet}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSendReply} className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendReply();
                      }
                    }}
                    placeholder="Write a real-time reply to the client..."
                    className="flex-1 px-3 py-2 border border-[#C8D8CD] rounded-xl text-xs resize-none focus:outline-none focus:border-[#2E7D4F]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyDraft.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#2E7D4F] text-white text-xs font-semibold rounded-xl hover:bg-[#1F5A37] disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
