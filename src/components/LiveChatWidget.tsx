import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ExternalLink,
  LogIn,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  Send,
  X,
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
  sendLiveChatMessage,
  subscribeMySupportThread,
  subscribeThreadMessages,
} from '../lib/academyService';

interface LiveChatWidgetProps {
  userProfile: UserProfile | null;
  supportSettings: SupportSettings;
  isAdmin: boolean;
  onSignIn: () => Promise<void>;
}

const CHAT_TOPICS = [
  'Course & Syllabus Question',
  'Diabetes & Obesity Track',
  'Payment & Access Support',
  'CPD Certificate Inquiry',
];

function formatMessageTime(ts: unknown): string {
  if (!ts || typeof ts !== 'object') return '';
  const maybe = ts as { toDate?: () => Date };
  if (typeof maybe.toDate !== 'function') return '';
  return maybe.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function LiveChatWidget({
  userProfile,
  supportSettings,
  isAdmin,
  onSignIn,
}: LiveChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState(CHAT_TOPICS[0]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [errorText, setErrorText] = useState('');

  const [thread, setThread] = useState<SupportThread | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const whatsappUrl = useMemo(
    () => formatWhatsAppUrl(supportSettings.whatsappNumber, supportSettings.whatsappMessage),
    [supportSettings.whatsappNumber, supportSettings.whatsappMessage]
  );

  // Subscribe to the signed-in user's support thread header
  useEffect(() => {
    if (!userProfile) {
      setThread(null);
      setMessages([]);
      return;
    }
    const unsub = subscribeMySupportThread(userProfile.uid, (nextThread) => {
      setThread(nextThread);
      if (nextThread?.topic) {
        setTopic(nextThread.topic);
      }
    });
    return () => unsub();
  }, [userProfile]);

  // Subscribe to real-time messages only when drawer is open and user has a thread
  useEffect(() => {
    if (!open || !userProfile || !thread) return;
    const unsub = subscribeThreadMessages(userProfile.uid, (items) => {
      setMessages(items);
    });
    return () => unsub();
  }, [open, userProfile, thread?.id]);

  // Clear unread count for user when drawer opens
  useEffect(() => {
    if (open && userProfile && thread && thread.unreadByUser > 0) {
      markSupportThreadRead(userProfile.uid, 'client').catch(() => {});
    }
  }, [open, userProfile, thread?.unreadByUser]);

  // Auto-scroll to newest message
  useEffect(() => {
    if (open && messages.length > 0) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!userProfile || !draft.trim() || sending) return;
    setSending(true);
    setErrorText('');
    const messageText = draft.trim();
    setDraft('');
    try {
      await sendLiveChatMessage({
        threadOwner: userProfile,
        senderId: userProfile.uid,
        senderName: userProfile.displayName,
        senderRole: 'client',
        text: messageText,
        topic,
      });
    } catch (err) {
      setDraft(messageText);
      setErrorText(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const unreadCount = thread?.unreadByUser ?? 0;

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3 no-print">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Live Chat and WhatsApp Support"
            className="w-[calc(100vw-2rem)] sm:w-[390px] max-h-[80vh] bg-white border border-[#DCE7DF] rounded-2xl shadow-xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-[#143322] text-white px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#9EE2B5] shrink-0" />
                  <h2 className="font-display text-base font-semibold truncate">
                    Dr Nutrition Live Support
                  </h2>
                </div>
                <p className="text-[11px] text-[#B8D8C4] truncate mt-0.5">
                  {supportSettings.supportHours || 'Mon–Sat · 9:00 AM – 8:00 PM'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-[#CBE0D2] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
                aria-label="Close live chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Direct WhatsApp Channel Strip */}
            <div className="px-4 py-3 bg-[#ECF6EF] border-b border-[#DCE7DF] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#15201B]">Prefer WhatsApp?</div>
                <div className="text-[11px] text-[#52635A] truncate">
                  {whatsappUrl
                    ? `Direct chat · ${supportSettings.whatsappNumber}`
                    : 'Connect directly with our team'}
                </div>
              </div>
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1F7A4C] text-white text-xs font-semibold rounded-lg hover:bg-[#165C39] transition-colors whitespace-nowrap shrink-0"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>WhatsApp Chat</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <a
                  href="https://www.instagram.com/drnutrition24"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#BBD4C3] text-[#1F5A37] text-xs font-semibold rounded-lg hover:bg-[#F3F9F5] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>@drnutrition24</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {isAdmin && !whatsappUrl && (
              <div className="px-4 py-2 bg-[#FEF3C7] border-b border-[#FDE68A] text-[11px] text-[#92400E]">
                Admin Tip: Add your WhatsApp number inside Admin Dashboard &rarr; Live Chat to enable the direct
                WhatsApp button for visitors.
              </div>
            )}

            {/* Chat Body */}
            {!supportSettings.liveChatEnabled ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-sm font-medium text-[#15201B]">
                  Web live chat is currently paused.
                </p>
                <p className="text-xs text-[#52635A]">
                  Please message us via {whatsappUrl ? 'WhatsApp above or ' : ''}
                  <a href="mailto:drnutrition24@gmail.com" className="text-[#2E7D4F] underline">
                    drnutrition24@gmail.com
                  </a>
                  .
                </p>
              </div>
            ) : !userProfile ? (
              <div className="p-5 space-y-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#15201B]">
                    Message the Dr Nutrition Team Live
                  </p>
                  <p className="text-xs text-[#52635A] leading-relaxed">
                    Sign in with Google so our nutrition administrators can reply directly to your profile in real time.
                  </p>
                </div>

                <label className="block text-xs font-semibold text-[#15201B] space-y-1">
                  <span>Topic</span>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-xs bg-white"
                  >
                    {CHAT_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-[#15201B] space-y-1">
                  <span>Your Question (saved until you sign in)</span>
                  <textarea
                    rows={3}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Ask about courses, diabetes/obesity tracks, or payment verification..."
                    className="w-full px-3 py-2 border border-[#C8D8CD] rounded-lg text-xs"
                  />
                </label>

                <button
                  type="button"
                  onClick={onSignIn}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2E7D4F] text-white text-xs font-semibold rounded-xl hover:bg-[#1F5A37] transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In with Google to Start Chat</span>
                </button>
              </div>
            ) : (
              <>
                {/* Topic & Status Strip */}
                <div className="px-4 py-2.5 bg-[#F8FBF9] border-b border-[#ECF2EE] flex items-center justify-between gap-2 text-xs">
                  <select
                    aria-label="Conversation topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="flex-1 min-w-0 bg-white border border-[#DCE7DF] rounded-lg px-2 py-1 text-[11px] font-medium text-[#15201B] truncate"
                  >
                    {CHAT_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase shrink-0 ${
                      thread?.status === 'resolved' ? 'text-[#52635A]' : 'text-[#1F5A37]'
                    }`}
                  >
                    {thread?.status === 'resolved' ? 'Resolved' : 'Live Desk'}
                  </span>
                </div>

                {/* Messages Transcript */}
                <div className="flex-1 min-h-[220px] max-h-[340px] overflow-y-auto p-4 space-y-3 bg-[#FAFDFB]">
                  {messages.length === 0 ? (
                    <div className="bg-white border border-[#DCE7DF] rounded-xl p-4 text-xs text-[#52635A] space-y-1.5">
                      <p className="font-semibold text-[#15201B]">
                        Hello {userProfile.displayName}, how can we help?
                      </p>
                      <p className="leading-relaxed">
                        Send a message below and a Dr Nutrition administrator will respond directly from the dashboard.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.senderRole === 'client';
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                              isMine
                                ? 'bg-[#2E7D4F] text-white rounded-br-sm'
                                : 'bg-white border border-[#DCE7DF] text-[#15201B] rounded-bl-sm'
                            }`}
                          >
                            {!isMine && (
                              <div className="text-[10px] font-semibold text-[#1F5A37] mb-0.5">
                                {msg.senderName} · Admin
                              </div>
                            )}
                            <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                          </div>
                          <span className="text-[10px] font-mono tabular-nums text-[#52635A] mt-1 px-1">
                            {formatMessageTime(msg.createdAt)}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={scrollEndRef} />
                </div>

                {errorText && (
                  <div className="px-4 py-2 bg-[#FEE4E2] text-[#B42318] text-[11px] font-medium">
                    {errorText}
                  </div>
                )}

                {/* Reply Composer */}
                <form
                  onSubmit={handleSend}
                  className="p-3 bg-white border-t border-[#DCE7DF] flex items-end gap-2"
                >
                  <textarea
                    rows={1}
                    maxLength={2000}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Type your message..."
                    className="flex-1 px-3 py-2 border border-[#C8D8CD] rounded-xl text-xs resize-none max-h-24 focus:outline-none focus:border-[#2E7D4F]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="p-2.5 bg-[#2E7D4F] text-white rounded-xl hover:bg-[#1F5A37] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Bottom Floating Launcher Pair */}
      <div className="flex items-center gap-2.5">
        {whatsappUrl && !open && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-3 bg-[#1F7A4C] text-white text-xs font-semibold rounded-full shadow-lg hover:bg-[#165C39] transition-all whitespace-nowrap"
            aria-label="Chat on WhatsApp"
          >
            <PhoneCall className="w-4 h-4" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
        )}

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-3 bg-[#2E7D4F] text-white text-xs font-semibold rounded-full shadow-lg hover:bg-[#1F5A37] transition-all cursor-pointer whitespace-nowrap"
          aria-expanded={open}
          aria-label="Toggle live chat"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{open ? 'Close Chat' : 'Live Chat'}</span>
          {unreadCount > 0 && !open && (
            <span className="font-mono tabular-nums px-1.5 py-0.5 bg-white text-[#1F5A37] rounded-full text-[10px] font-bold">
              {unreadCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
