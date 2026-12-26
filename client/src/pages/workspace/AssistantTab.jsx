import { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, Send, Sparkles, User, Wrench } from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ProposalCard } from '../../components/ProposalCard';
import { renderInlineMarkdown } from '../../utils/format';

const QUICK_PROMPTS = [
  'What should I visit on day two?',
  'Can I reduce my budget?',
  'What if it rains tomorrow?',
  'Suggest places near my hotel',
  'Change my transport to train',
  'Add one more day to my trip',
];

function FormattedText({ text }) {
  return (
    <div className="space-y-1.5 text-sm leading-relaxed whitespace-pre-wrap">
      {String(text)
        .split('\n')
        .map((line, lineIdx) => (
          <p key={lineIdx}>
            {renderInlineMarkdown(line).map((tok) => {
              if (tok.type === 'strong') return <strong key={tok.key}>{tok.value}</strong>;
              if (tok.type === 'em') return <em key={tok.key}>{tok.value}</em>;
              return <span key={tok.key}>{tok.value}</span>;
            })}
          </p>
        ))}
    </div>
  );
}

export function AssistantTab({ trip, onTripUpdated }) {
  const { showToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [applyingMsgId, setApplyingMsgId] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getConversation(trip.id)
      .then((res) => active && setMessages(res.messages || []))
      .catch((err) => showToast(err.message || 'Could not load assistant chat.', 'error'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [trip.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (text) => {
    const trimmed = String(text || input).trim();
    if (!trimmed || sending) return;
    setInput('');
    setSending(true);
    try {
      const res = await api.sendChat(trip.id, trimmed);
      setMessages(res.messages || []);
    } catch (err) {
      showToast(err.message || 'Failed to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleApproveProposal = async (msgId, proposal) => {
    setApplyingMsgId(msgId);
    try {
      const res = await api.applyProposal(trip.id, proposal.proposedPatch);
      onTripUpdated(res.trip);
      const refreshed = await api.getConversation(trip.id);
      setMessages(refreshed.messages || []);
      showToast('Changes approved and saved to your itinerary & budget!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not apply proposed changes.', 'error');
    } finally {
      setApplyingMsgId(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-sand-200 shadow-card overflow-hidden flex flex-col h-[72vh] min-h-[540px] animate-fade-up">
      {/* Header */}
      <div className="px-5 sm:px-6 py-4 bg-white border-b border-sand-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-md bg-navy-900 text-white flex items-center justify-center">
            <Bot className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="font-semibold text-navy-900 text-sm sm:text-base">Trip Assistant</h2>
            <p className="text-[11px] text-navy-500">
              {trip.destination} context · Proposes validated edits before saving
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium bg-sand-100 border border-sand-200 px-2.5 py-1 rounded-md text-navy-700">
          Approval-gated actions
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-sand-50/60">
        {loading ? (
          <div className="h-full flex items-center justify-center text-slate-500 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-tealbrand-600" />
            <span className="text-sm">Loading conversation context...</span>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="h-8 w-8 rounded-md bg-sand-100 border border-sand-200 text-navy-900 flex items-center justify-center shrink-0 mt-1">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div className={`max-w-[88%] sm:max-w-[78%] space-y-3 ${isUser ? 'items-end flex flex-col' : ''}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 shadow-soft ${
                      isUser
                        ? 'bg-navy-900 text-white rounded-tr-sm'
                        : 'bg-white border border-sand-200 text-navy-900 rounded-tl-sm'
                    }`}
                  >
                    {!isUser && msg.actions?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {msg.actions.map((a, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold bg-tealbrand-50 text-tealbrand-800 border border-tealbrand-200 px-2 py-0.5 rounded-full"
                          >
                            <Wrench className="h-2.5 w-2.5" />
                            {a}
                          </span>
                        ))}
                      </div>
                    )}
                    <FormattedText text={msg.content} />
                  </div>

                  {!isUser && msg.proposal && (
                    <div className="w-full">
                      <ProposalCard
                        compact
                        proposal={msg.proposal}
                        applying={applyingMsgId === msg.id}
                        onApprove={(prop) => handleApproveProposal(msg.id, prop)}
                        onDismiss={() =>
                          setMessages((prev) =>
                            prev.map((m) => (m.id === msg.id ? { ...m, proposal: null } : m))
                          )
                        }
                      />
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="h-8 w-8 rounded-full bg-tealbrand-600 text-white flex items-center justify-center shrink-0 mt-1">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-navy-900 text-tealbrand-200 flex items-center justify-center">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
            <div className="bg-white border border-sand-200 rounded-2xl px-4 py-2.5 text-sm text-slate-500">
              Analyzing your trip &amp; preparing tool action...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-4 pt-3 pb-2 bg-white border-t border-sand-200 flex gap-2 overflow-x-auto">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={sending}
            onClick={() => sendMessage(q)}
            className="shrink-0 text-xs font-medium bg-sand-50 hover:bg-tealbrand-50 text-navy-900 hover:text-tealbrand-800 border border-sand-200 hover:border-tealbrand-300 px-3 py-1.5 rounded-full transition"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-4 bg-white border-t border-sand-200 flex items-center gap-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask TripPilot AI to adjust days, reduce budget, swap for rain..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-sand-200 text-sm focus:outline-none focus:ring-2 focus:ring-tealbrand-500/40"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="inline-flex items-center gap-2 bg-tealbrand-600 hover:bg-tealbrand-700 disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-xl transition"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline text-sm">Send</span>
        </button>
      </form>
    </div>
  );
}
