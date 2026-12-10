import React, { useState } from 'react';
import { BookOpen, Bot, Loader2, MessageSquarePlus, Send, Trash2 } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Badge, Button, Card, ErrorState, LoadingState } from '@/components/ui';
import { useAsyncResource, useToast } from '@/hooks';
import { assistantService } from '@/services/platformServices';
import { AssistantCitation } from '@/types';
import { formatDateTime } from '@/utils/formatters';

const SUGGESTED_QUESTIONS = [
  'What temperature and time rules apply before dispatching hot-held cooked trays?',
  'Which allergens must be labelled on donated bakery containers?',
  'Can the ML surplus prediction certify whether food is safe to donate?',
];

export const AssistantPage: React.FC = () => {
  const { showToast } = useToast();
  const [activeConvId, setActiveConvId] = useState<string>('conv-1');
  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [selectedCitation, setSelectedCitation] = useState<AssistantCitation | null>(null);

  const {
    data: conversations,
    isLoading,
    error,
    reload,
    setData: setConversations,
  } = useAsyncResource(() => assistantService.getConversations(), []);

  const activeConv =
    (conversations ?? []).find((c) => c.id === activeConvId) ?? (conversations ?? [])[0];

  const handleNewThread = async () => {
    try {
      const created = await assistantService.createConversation('New Compliance Query');
      setConversations((prev) => [created, ...(prev ?? [])]);
      setActiveConvId(created.id);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Could not create conversation',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleDeleteThread = async (id: string) => {
    try {
      await assistantService.deleteConversation(id);
      const remaining = (conversations ?? []).filter((c) => c.id !== id);
      setConversations(remaining);
      if (activeConvId === id && remaining[0]) {
        setActiveConvId(remaining[0].id);
      }
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const sendQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const targetId = activeConv?.id || 'conv-1';
    setSending(true);
    setPrompt('');
    try {
      const updated = await assistantService.sendMessage(targetId, trimmed);
      setConversations((prev) => {
        const list = prev ?? [];
        const exists = list.some((c) => c.id === updated.id);
        return exists ? list.map((c) => (c.id === updated.id ? updated : c)) : [updated, ...list];
      });
      setActiveConvId(updated.id);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Assistant unavailable',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <DashboardLayout
      title="RePlate Operations Assistant"
      subtitle="Ask food safety SOP, allergen labelling, and redistribution workflow questions with cited references."
      actions={
        <Button
          size="sm"
          leftIcon={<MessageSquarePlus className="h-4 w-4" />}
          onClick={() => void handleNewThread()}
        >
          New Thread
        </Button>
      }
    >
      {isLoading ? (
        <LoadingState message="Loading conversation history..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* History Sidebar */}
          <Card className="lg:col-span-4 h-fit">
            <h2 className="text-sm font-semibold text-[#18181B] mb-3">Conversation History</h2>
            <div className="space-y-2">
              {(conversations ?? []).map((conv) => (
                <div
                  key={conv.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs transition-colors ${
                    conv.id === activeConv?.id
                      ? 'border-[#14532D] bg-[#F4F8F2]'
                      : 'border-[#E7E2D2] bg-white hover:bg-[#FAF9F4]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="font-medium text-[#18181B] truncate">{conv.title}</p>
                    <p className="text-[11px] text-[#71717A]">{conv.messages.length} messages</p>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete conversation ${conv.title}`}
                    onClick={() => void handleDeleteThread(conv.id)}
                    className="rounded-lg p-1.5 text-[#71717A] hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-5 border-t border-[#E7E2D2] pt-4">
              <p className="text-xs font-semibold text-[#52525B] mb-2">Suggested Questions</p>
              <div className="space-y-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendQuery(q)}
                    className="w-full rounded-xl border border-[#E7E2D2] bg-[#FAF9F4] p-2.5 text-left text-xs text-[#18181B] hover:border-[#14532D]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Chat Pane */}
          <Card className="lg:col-span-8 flex flex-col min-h-[520px]" padding="none">
            <div className="flex items-center justify-between border-b border-[#E7E2D2] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-[#14532D]" />
                <span className="text-sm font-semibold text-[#18181B]">
                  {activeConv?.title || 'New Conversation'}
                </span>
              </div>
              <Badge tone="forest">Cited SOP Mode</Badge>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {(activeConv?.messages ?? []).length === 0 ? (
                <div className="py-12 text-center text-sm text-[#52525B]">
                  Ask a question or select one of the suggested compliance prompts to begin.
                </div>
              ) : (
                activeConv?.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#14532D] text-white'
                          : 'border border-[#E7E2D2] bg-[#FAF9F4] text-[#18181B]'
                      }`}
                    >
                      <p>{msg.content}</p>
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E7E2D2] pt-2.5">
                          {msg.citations.map((cit) => (
                            <button
                              key={cit.id}
                              type="button"
                              onClick={() => setSelectedCitation(cit)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#C5DAC0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#14532D] hover:bg-[#F4F8F2]"
                            >
                              <BookOpen className="h-3 w-3" />
                              {cit.title}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="mt-1 text-[11px] text-[#71717A]">
                      {formatDateTime(msg.createdAt)}
                    </span>
                  </div>
                ))
              )}

              {sending && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#E7E2D2] bg-[#FAF9F4] px-3.5 py-2 text-xs text-[#52525B]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#14532D]" />
                  Checking SOP documents...
                </div>
              )}
            </div>

            {selectedCitation && (
              <div className="mx-5 mb-3 rounded-xl border border-[#C5DAC0] bg-[#F4F8F2] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#14532D]">
                    {selectedCitation.title} — {selectedCitation.section}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCitation(null)}
                    className="text-[#52525B] hover:underline"
                  >
                    Close
                  </button>
                </div>
                <p className="mt-1 text-[#18181B]">{selectedCitation.excerpt}</p>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendQuery(prompt);
              }}
              className="flex items-center gap-2 border-t border-[#E7E2D2] p-4"
            >
              <input
                type="text"
                aria-label="Ask RePlate Assistant"
                placeholder="Ask about storage temperatures, allergen labels, or claim windows..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="flex-1 rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm"
              />
              <Button
                type="submit"
                disabled={sending || !prompt.trim()}
                leftIcon={<Send className="h-4 w-4" />}
              >
                Send
              </Button>
            </form>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
};
