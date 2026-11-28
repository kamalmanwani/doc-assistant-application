import { useEffect, useRef, useState } from "react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  ArrowUp,
  BookOpen,
  FileText,
  LoaderCircle,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Quote,
  Sparkles,
  X,
} from "lucide-react";
import type { ChatMessage, RagSource, UploadedPdf } from "../types";
import { askQuestion } from "../lib/api";

const suggestions = [
  "Summarize the main points",
  "What dates or deadlines should I know?",
  "List the key facts and figures",
];

const sourceName = (source: RagSource) =>
  source.metadata?.source || "Uploaded document";

const sourcePage = (source: RagSource) =>
  source.metadata?.page ? `Page ${source.metadata.page}` : "Page not specified";

const sourceExcerpt = (source: RagSource) =>
  source.excerpt || source.content || source.text || "";

type ChatScreenProps = {
  files: UploadedPdf[];
  onManage: () => void;
};

export function ChatScreen({ files, onManage }: ChatScreenProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [detail, setDetail] = useState<RagSource | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const readyFiles = files.filter((file) => file.status === "ready");

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const send = async (value = question) => {
    const trimmed = value.trim();
    if (!trimmed || busy) return;

    setQuestion("");
    setError("");
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", content: trimmed },
    ]);
    setBusy(true);

    try {
      const response = await askQuestion(trimmed);
      const answer =
        response.answer?.trim() ||
        "I couldn't find relevant information in your uploaded documents.";

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: answer,
          sources: response.sources || [],
          noAnswer:
            /could not find relevant information|couldn't find|not found in the uploaded documents|not present in the context/i.test(
              answer,
            ),
        },
      ]);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : "Request failed",
      );
    } finally {
      setBusy(false);
      textareaRef.current?.focus();
    }
  };

  return (
    <main className="chat-page">
      <div className={`chat-layout ${sidebarOpen ? "" : "collapsed"}`}>
        {sidebarOpen && (
          <aside className="sidebar">
            <div className="sidebar-top">
              <div className="sidebar-label">YOUR LIBRARY</div>
              <h2>Documents</h2>
            </div>

            <div className="library-list">
              {readyFiles.map((file) => (
                <div className="library-item" key={file.id}>
                  <FileText size={16} />
                  <span title={file.file.name}>{file.file.name}</span>
                  <i />
                </div>
              ))}
              {readyFiles.length === 0 && (
                <span className="library-empty">No indexed documents</span>
              )}
            </div>

            <button className="outline manage" onClick={onManage}>
              <ArrowLeft size={15} />
              Manage documents
            </button>
          </aside>
        )}

        <section className="chat-panel">
          <header className="chat-head">
            <div className="chat-title">
              <button
                className="icon-btn"
                aria-label="Toggle sidebar"
                onClick={() => setSidebarOpen((open) => !open)}
              >
                {sidebarOpen ? (
                  <PanelLeftClose size={17} />
                ) : (
                  <PanelLeftOpen size={17} />
                )}
              </button>
              <div>
                <b>Ask your documents</b>
                <small>
                  {readyFiles.length} indexed{" "}
                  {readyFiles.length === 1 ? "document" : "documents"}
                </small>
              </div>
            </div>
            <span className="assistant-status"><i /> AI ASSISTANT</span>
          </header>

          <div className="thread">
            {messages.length === 0 ? (
              <div className="welcome">
                <div className="welcome-icon"><MessageCircle size={22} /></div>
                <div className="eyebrow">DOCUMENT ASSISTANT</div>
                <h1>
                  What would you like
                  <br />
                  <em>to know?</em>
                </h1>
                <div className="suggestions">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => void send(suggestion)}
                    >
                      <Sparkles size={15} />
                      <span>{suggestion}</span>
                      <b>↗</b>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="messages">
                {messages.map((message) => (
                  <article
                    className={`message ${message.role}`}
                    key={message.id}
                  >
                    {message.role === "user" ? (
                      <div className="user-bubble">{message.content}</div>
                    ) : (
                      <div className="answer">
                        <div className="answer-label">
                          <span><Sparkles size={13} /></span>
                          DOCUMENT ASSISTANT
                        </div>
                       <div className="answer-text">
                           <ReactMarkdown remarkPlugins={[remarkGfm]}>
                               {message.content}
                           </ReactMarkdown>
                       </div>

                        {!!message.sources?.length && (
                          <div className="sources">
                            <div className="source-heading">
                              <Quote size={14} />
                              SOURCES
                            </div>
                            {message.sources.map((source, index) => (
                              <div
                                className="source"
                                key={`${source.id || index}-${sourceName(source)}`}
                              >
                                {sourceExcerpt(source) && (
                                  <blockquote>{sourceExcerpt(source)}</blockquote>
                                )}
                                <button
                                  className="source-chip"
                                  onClick={() => setDetail(source)}
                                >
                                  <FileText size={13} />
                                  {sourceName(source)} · {sourcePage(source)} ↗
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {message.noAnswer && (
                          <div className="no-answer">
                            <BookOpen size={15} />
                            Try a more specific question.
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                ))}

                {busy && (
                  <div className="thinking">
                    <Sparkles size={15} />
                    Thinking
                    <span className="thinking-dots"><i /><i /><i /></span>
                    <LoaderCircle className="spin" size={15} />
                  </div>
                )}
                <div ref={endRef} />
              </div>
            )}
          </div>

          {error && (
            <div className="chat-error" role="alert">
              {error}
              <button onClick={() => setError("")} aria-label="Dismiss">
                <X size={15} />
              </button>
            </div>
          )}

          <div className="composer-wrap">
            <div className="composer">
              <textarea
                ref={textareaRef}
                rows={2}
                value={question}
                disabled={busy}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send();
                  }
                }}
                placeholder="Ask anything about your PDFs..."
                aria-label="Your question"
              />
              <button
                className="send"
                disabled={!question.trim() || busy}
                onClick={() => void send()}
                aria-label="Send question"
              >
                {busy ? (
                  <LoaderCircle className="spin" size={18} />
                ) : (
                  <ArrowUp size={19} />
                )}
              </button>
            </div>
            <small>↵ Enter to send · Shift + Enter for a new line</small>
          </div>
        </section>
      </div>

      {detail && (
        <div
          className="modal-bg"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetail(null);
          }}
        >
          <section
            className="source-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="source-modal-title"
          >
            <header>
              <div>
                <small>RETRIEVED SOURCE</small>
                <h2 id="source-modal-title">{sourceName(detail)}</h2>
              </div>
              <button
                className="icon-btn"
                onClick={() => setDetail(null)}
                aria-label="Close"
              >
                <X />
              </button>
            </header>
            <p className="source-page">
              <FileText size={15} />
              {sourcePage(detail)}
            </p>
            {sourceExcerpt(detail) && (
              <blockquote>{sourceExcerpt(detail)}</blockquote>
            )}
            <button className="primary modal-done" onClick={() => setDetail(null)}>
              Done
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
