import { useEffect, useState } from "react";
import { BookOpenText, Moon, Sparkles, Sun } from "lucide-react";
import { UploadScreen } from "./components/UploadScreen";
import { ChatScreen } from "./components/ChatScreen";
import type { UploadedPdf } from "./types";

export default function App() {
  const [screen, setScreen] = useState<"upload" | "chat">("upload");
  const [files, setFiles] = useState<UploadedPdf[]>([]);
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("document-assistant-theme");
    return saved
      ? saved === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("document-assistant-theme", dark ? "dark" : "light");
  }, [dark]);

  return (
    <div className="app">
      <header className="topbar">
        <button
          className="brand"
          onClick={() => setScreen("upload")}
          aria-label="Go to document upload"
        >
          <span className="brand-mark"><BookOpenText size={19} /></span>
          <span>document<span className="brand-muted">assistant</span></span>
        </button>

        <div className="top-actions">
          <span className="workspace-pill"><i /> PRIVATE WORKSPACE</span>
          <button
            className="theme"
            onClick={() => setDark((value) => !value)}
            aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
            title={`Switch to ${dark ? "light" : "dark"} mode`}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {screen === "upload" ? (
        <UploadScreen
          files={files}
          setFiles={setFiles}
          onStart={() => setScreen("chat")}
        />
      ) : (
        <ChatScreen files={files} onManage={() => setScreen("upload")} />
      )}

      <footer className="footer">
        <span><Sparkles size={13} /> Your documents, ready when you are.</span>
        <span>DOCUMENT ASSISTANT</span>
      </footer>
    </div>
  );
}
