'use client';

import { useState, useRef, useEffect } from 'react';
import { chatAPI } from '@/lib/api';
import { ChatMessage } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Loader, User, Bot } from 'lucide-react';
import { formatDuration } from '@/lib/utils';

interface ChatInterfaceProps {
  videoId: string;
}

export function ChatInterface({ videoId }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Send message
  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await chatAPI.sendMessage(
        [...messages, userMessage],
        videoId
      );

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response.data.data.message,
        references: response.data.data.references || [],
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Xin lỗi, đã xảy ra lỗi. Vui lòng thử lại.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Jump to timestamp
  const jumpToTime = (time: number) => {
    if ((window as any).seekVideo) {
      (window as any).seekVideo(time);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b bg-gray-50 flex-shrink-0">
        <h3 className="font-semibold">💬 Chat với Video</h3>
        <p className="text-xs text-gray-500">Hỏi về nội dung video</p>
      </div>

      {/* Messages - ✅ Sử dụng overflow-y-auto thay vì ScrollArea */}
      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto p-4"
        style={{ height: 0 }} // ✅ Trick để flex-1 hoạt động với overflow
      >
        <div className="space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              <Bot className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">Bắt đầu hỏi về nội dung video</p>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-2 ${
                msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  msg.role === 'user' ? 'bg-blue-600' : 'bg-gray-600'
                }`}
              >
                {msg.role === 'user' ? (
                  <User className="w-4 h-4 text-white" />
                ) : (
                  <Bot className="w-4 h-4 text-white" />
                )}
              </div>

              {/* Message */}
              <div className="flex-1 max-w-[80%]">
                <div
                  className={`rounded-lg px-3 py-2 text-sm ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {msg.content}
                  </p>

                  {/* References */}
                  {msg.references && msg.references.length > 0 && (
                    <div className="mt-2 space-y-1 border-t border-white/20 pt-2">
                      <p className="text-xs font-medium opacity-75">Nguồn:</p>
                      {msg.references.map((ref, i) => (
                        <button
                          key={i}
                          onClick={() => jumpToTime(ref.startTime)}
                          className="block w-full text-left text-xs bg-white/10 hover:bg-white/20 rounded p-2 transition"
                        >
                          <span className="font-mono">
                            [{formatDuration(ref.startTime)}]
                          </span>
                          <p className="mt-1 line-clamp-2 opacity-90">{ref.text}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-2">
              <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-gray-100 rounded-lg px-3 py-2">
                <Loader className="w-4 h-4 animate-spin text-gray-600" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="p-4 border-t bg-white flex-shrink-0">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Hỏi về video..."
            disabled={loading}
            className="flex-1"
          />
          <Button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            size="icon"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-xs text-gray-400 mt-1.5">
          Enter để gửi • Shift+Enter để xuống dòng
        </p>
      </div>
    </div>
  );
}
