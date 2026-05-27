import { CSSProperties, FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { generateAssistantReplyResult } from './features/assistant/assistantService';
import {
  canSubmitPrompt,
  createCancelledAssistantMessage,
  SLOW_RESPONSE_NOTICE_DELAY_MS,
  type AssistantStatus,
  type ConversationMessage
} from './features/assistant/conversationControls';
import { getStatusBadgeClassName, getStatusBadgeLabel } from './features/assistant/statusDisplay';

type ActiveReply = {
  id: number;
  controller: AbortController;
  replyDelayId: number;
  slowNoticeId: number;
};

export default function App(): JSX.Element {
  const [input, setInput] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [status, setStatus] = useState<AssistantStatus>('Ready');
  const [showSlowResponseNotice, setShowSlowResponseNotice] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const activeReplyRef = useRef<ActiveReply | null>(null);
  const replyIdRef = useRef(0);
  const [messages, setMessages] = useState<ConversationMessage[]>([
    {
      role: 'assistant',
      text: 'こんにちは。Jarvis Assistantです。\n将来的に予定、メール、画面内容を理解してサポートします。'
    }
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, status, showSlowResponseNotice]);

  useEffect(() => {
    return () => {
      cancelActiveReply(false);
    };
  }, []);

  function submitPrompt(): void {
    const trimmedInput = input.trim();
    if (!canSubmitPrompt(trimmedInput, status)) {
      return;
    }

    const replyId = replyIdRef.current + 1;
    replyIdRef.current = replyId;
    const controller = new AbortController();

    setIsExpanded(true);
    setStatus('Thinking');
    setShowSlowResponseNotice(false);
    setMessages((currentMessages) => [
      ...currentMessages,
      { role: 'user', text: trimmedInput }
    ]);
    setInput('');

    const slowNoticeId = window.setTimeout(() => {
      if (activeReplyRef.current?.id === replyId && !controller.signal.aborted) {
        setShowSlowResponseNotice(true);
      }
    }, SLOW_RESPONSE_NOTICE_DELAY_MS);

    const replyDelayId = window.setTimeout(() => {
      if (activeReplyRef.current?.id !== replyId || controller.signal.aborted) {
        return;
      }

      void generateAssistantReplyResult(trimmedInput, {}, { signal: controller.signal })
        .then((result) => {
          if (activeReplyRef.current?.id !== replyId || controller.signal.aborted) {
            return;
          }

          setMessages((currentMessages) => [
            ...currentMessages,
            {
              role: 'assistant',
              text: result.message,
              connector: result.connectorResult.connector,
              status: result.connectorResult.status,
              error: result.connectorResult.error
            }
          ]);
        })
        .catch(() => {
          if (activeReplyRef.current?.id !== replyId || controller.signal.aborted) {
            return;
          }

          setMessages((currentMessages) => [
            ...currentMessages,
            {
              role: 'assistant',
              text: '応答の生成中に問題が発生しました。もう一度お試しください。'
            }
          ]);
        })
        .finally(() => {
          if (activeReplyRef.current?.id === replyId) {
            clearActiveReply();
            setStatus('Ready');
            setShowSlowResponseNotice(false);
          }
        });
    }, 500);

    activeReplyRef.current = {
      id: replyId,
      controller,
      replyDelayId,
      slowNoticeId
    };
  }

  function clearActiveReply(): void {
    const activeReply = activeReplyRef.current;
    if (!activeReply) {
      return;
    }

    window.clearTimeout(activeReply.replyDelayId);
    window.clearTimeout(activeReply.slowNoticeId);
    activeReplyRef.current = null;
  }

  function cancelActiveReply(showCancelMessage = true): void {
    const activeReply = activeReplyRef.current;
    if (!activeReply) {
      return;
    }

    activeReply.controller.abort();
    clearActiveReply();
    setStatus('Ready');
    setShowSlowResponseNotice(false);

    if (showCancelMessage) {
      setMessages((currentMessages) => [
        ...currentMessages,
        createCancelledAssistantMessage()
      ]);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    submitPrompt();
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submitPrompt();
    }
  }

  return (
    <main className="shell">
      <section
        className={`overlay ${isExpanded ? 'expanded' : 'compact'} ${status.toLowerCase()}`}
        aria-label="Jarvis Assistant"
      >
        <header className="titlebar">
          <div className="brand">
            <span className="core-dot" aria-hidden="true" />
            <div>
              <h1>Jarvis</h1>
              <p>AI Assistant</p>
            </div>
          </div>
          <div className={`status ${status.toLowerCase()}`}>
            <span aria-hidden="true" />
            {status}
          </div>
        </header>

        <section className="signal-panel" aria-hidden="true">
          <div className={`orb ${status.toLowerCase()}`}>
            <span />
          </div>
          <div className="waveform">
            {Array.from({ length: 22 }).map((_, index) => (
              <i key={index} style={{ '--bar-index': index } as CSSProperties} />
            ))}
          </div>
        </section>

        <section className="conversation" aria-live="polite">
          <div className="messages">
            {messages.map((message, index) => (
              <article className={`message ${message.role}`} key={`${message.role}-${index}`}>
                <span>{message.role === 'user' ? 'You' : 'Jarvis'}</span>
                <p>{message.text}</p>
                {message.role === 'assistant' && message.connector && message.status ? (
                  <div className={getStatusBadgeClassName(message.status)}>
                    <small>{getStatusBadgeLabel(message.connector, message.status)}</small>
                  </div>
                ) : null}
              </article>
            ))}
            {status === 'Thinking' ? (
              <article className="message assistant thinking-message">
                <span>Jarvis</span>
                <p>
                  Thinking
                  <span className="thinking-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                </p>
                {showSlowResponseNotice ? (
                  <small className="slow-response-note">応答を取得しています...</small>
                ) : null}
              </article>
            ) : null}
            <div ref={messagesEndRef} />
          </div>
        </section>

        <form className="composer" onSubmit={handleSubmit}>
          <textarea
            aria-label="Ask Jarvis Assistant"
            placeholder="メッセージを入力..."
            rows={2}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onClick={() => setIsExpanded(true)}
            onFocus={() => setIsExpanded(true)}
            onKeyDown={handleInputKeyDown}
          />
          {status === 'Thinking' ? (
            <button className="cancel-button" type="button" onClick={() => cancelActiveReply()}>
              Cancel
            </button>
          ) : (
            <button type="submit" disabled={!canSubmitPrompt(input, status)}>
              Send
            </button>
          )}
        </form>
      </section>
    </main>
  );
}
