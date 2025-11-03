import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader, BookOpen, Brain } from 'lucide-react';

interface Message {
  id: string;
  type: 'user' | 'bot';
  content: string;
  llmAnswer?: string;
  bookAnswer?: string;
  timestamp: Date;
}

interface ChatInterfaceProps {
  bookId: string | null;
}

export function ChatInterface({ bookId }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/query-medical-chatbot`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            query: input,
            bookId: bookId,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get response');
      }

      const data = await response.json();

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: data.finalAnswer,
        llmAnswer: data.llmAnswer,
        bookAnswer: data.bookAnswer,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error: any) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: `Error: ${error.message}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-interface">
      <div className="chat-header">
        <div className="header-content">
          <Bot size={32} />
          <div>
            <h1>Medical AI Assistant</h1>
            <p>Ask any medical question and get answers from AI and textbook knowledge</p>
          </div>
        </div>
        {!bookId && (
          <div className="warning-banner">
            <span>Please upload a medical textbook first to enable book-based answers</span>
          </div>
        )}
      </div>

      <div className="messages-container">
        {messages.length === 0 && (
          <div className="empty-state">
            <Bot size={64} />
            <h3>Welcome to Medical AI Assistant</h3>
            <p>Ask any medical question to get started</p>
            <div className="suggestions">
              <button onClick={() => setInput('What is hypertension?')}>
                What is hypertension?
              </button>
              <button onClick={() => setInput('Explain the symptoms of diabetes')}>
                Explain the symptoms of diabetes
              </button>
              <button onClick={() => setInput('What are the causes of anemia?')}>
                What are the causes of anemia?
              </button>
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div key={message.id} className={`message ${message.type}`}>
            <div className="message-avatar">
              {message.type === 'user' ? <User size={24} /> : <Bot size={24} />}
            </div>
            <div className="message-content">
              <div className="message-text">{message.content}</div>
              {message.type === 'bot' && message.llmAnswer && message.bookAnswer && (
                <div className="answer-details">
                  <details>
                    <summary>
                      <Brain size={16} />
                      View AI Model Answer
                    </summary>
                    <div className="detail-content">{message.llmAnswer}</div>
                  </details>
                  <details>
                    <summary>
                      <BookOpen size={16} />
                      View Textbook Answer
                    </summary>
                    <div className="detail-content">{message.bookAnswer}</div>
                  </details>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="message bot loading">
            <div className="message-avatar">
              <Bot size={24} />
            </div>
            <div className="message-content">
              <Loader className="spin" size={20} />
              <span>Thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="chat-input-form">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a medical question..."
          disabled={loading}
          className="chat-input"
        />
        <button type="submit" disabled={loading || !input.trim()} className="send-button">
          <Send size={20} />
        </button>
      </form>
    </div>
  );
}
