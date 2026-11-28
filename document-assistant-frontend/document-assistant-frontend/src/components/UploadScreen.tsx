import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  FileUp,
  LoaderCircle,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import type { UploadedPdf } from "../types";
import { uploadPdf } from "../lib/api";

const MAX_FILES = 3;
const MAX_FILE_BYTES = 20 * 1024 * 1024;

type UploadScreenProps = {
  files: UploadedPdf[];
  setFiles: Dispatch<SetStateAction<UploadedPdf[]>>;
  onStart: () => void;
};

export function UploadScreen({
  files,
  setFiles,
  onStart,
}: UploadScreenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState("");

  const updateFile = (id: string, patch: Partial<UploadedPdf>) => {
    setFiles((current) =>
      current.map((file) => (file.id === id ? { ...file, ...patch } : file)),
    );
  };

  const upload = async (item: UploadedPdf) => {
    updateFile(item.id, {
      status: "uploading",
      progress: 2,
      error: undefined,
    });

    try {
      const result = await uploadPdf(item.file, (progress) => {
        updateFile(item.id, {
          status: progress >= 85 ? "indexing" : "uploading",
          progress,
        });
      });

      updateFile(item.id, {
        status: "ready",
        progress: 100,
        chunksCreated: result.chunksCreated,
      });
    } catch (error) {
      updateFile(item.id, {
        status: "failed",
        progress: 0,
        error: error instanceof Error ? error.message : "Upload failed",
      });
    }
  };

  const addFiles = (fileList: FileList | File[]) => {
    setNotice("");
    const incoming = Array.from(fileList);
    const additions: UploadedPdf[] = [];

    for (const file of incoming) {
      if (
        !file.name.toLowerCase().endsWith(".pdf") ||
        (file.type && file.type !== "application/pdf")
      ) {
        setNotice(`${file.name}: only PDF files are accepted.`);
        continue;
      }

      if (file.size > MAX_FILE_BYTES) {
        setNotice(`${file.name}: exceeds the 20 MB limit.`);
        continue;
      }

      if (files.length + additions.length >= MAX_FILES) {
        setNotice("You can upload a maximum of 3 PDFs.");
        break;
      }

      const duplicate = [...files, ...additions].some(
        (item) => item.file.name === file.name && item.file.size === file.size,
      );

      if (duplicate) {
        setNotice(`${file.name} is already in the list.`);
        continue;
      }

      additions.push({
        id: crypto.randomUUID(),
        file,
        status: "queued",
        progress: 0,
      });
    }

    if (additions.length > 0) {
      setFiles((current) => [...current, ...additions]);
      void (async () => {
        for (const item of additions) {
          await upload(item);
        }
      })();
    }

    if (inputRef.current) inputRef.current.value = "";
  };

  const removeFile = (file: UploadedPdf) => {
    if (file.status === "uploading" || file.status === "indexing") return;

    setFiles((current) => current.filter((item) => item.id !== file.id));

    if (file.status === "ready") {
      setNotice(
        `${file.file.name} was removed from this screen. Its indexed data remains in the backend.`,
      );
    }
  };

  const readyCount = files.filter((file) => file.status === "ready").length;

  return (
    <main className="upload-page">
      <div className="hero-copy">
        <div className="eyebrow"><span /> YOUR DOCUMENT WORKSPACE</div>
        <h1>
          Your documents.
          <br />
          <em>One clear answer away.</em>
        </h1>
      </div>

      <section
        className={`dropzone ${dragging ? "drag" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
      >
        <div className="upload-symbol"><UploadCloud size={25} /></div>
        <h2>Upload your documents</h2>
        <p>Drag and drop PDF files here</p>
        <button
          className="primary"
          onClick={() => inputRef.current?.click()}
          disabled={files.length >= MAX_FILES}
        >
          <FileUp size={16} />
          Choose PDF files
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          onChange={(event) => {
            if (event.target.files) addFiles(event.target.files);
          }}
        />
        <div className="upload-limits">
          <span>PDF only</span><i />
          <span>20 MB max</span><i />
          <span>Up to 3 files</span>
        </div>
      </section>

      {notice && (
        <div className="notice" role="alert">
          <AlertCircle size={16} />
          {notice}
        </div>
      )}

      <section className="documents-section">
        <div className="section-row">
          <div>
            <h2>Your documents</h2>
            <p>{files.length} of {MAX_FILES} added</p>
          </div>
          <span className="count">{files.length}/{MAX_FILES}</span>
        </div>

        {files.length === 0 ? (
          <div className="empty">
            <div className="empty-icon"><FileText size={20} /></div>
            <b>No documents yet</b>
          </div>
        ) : (
          <div className="file-list">
            {files.map((file) => (
              <article className="file-row" key={file.id}>
                <div className="pdf-icon">PDF</div>
                <div className="file-info">
                  <b title={file.file.name}>{file.file.name}</b>
                  <small>
                    {(file.file.size / 1048576).toFixed(1)} MB
                    {file.chunksCreated !== undefined
                      ? ` · ${file.chunksCreated} chunks`
                      : ""}
                  </small>
                  {["uploading", "indexing"].includes(file.status) && (
                    <div className="progress">
                      <i style={{ width: `${file.progress}%` }} />
                    </div>
                  )}
                  {file.status === "failed" && (
                    <small className="error-text">{file.error}</small>
                  )}
                </div>

                <div className="file-actions">
                  {file.status === "ready" && (
                    <span className="ready"><CheckCircle2 size={15} /> Ready</span>
                  )}
                  {file.status === "failed" && (
                    <>
                      <span className="failed"><AlertCircle size={15} /> Failed</span>
                      <button
                        className="icon-btn"
                        title="Retry upload"
                        aria-label="Retry upload"
                        onClick={() => void upload(file)}
                      >
                        <RefreshCw size={15} />
                      </button>
                    </>
                  )}
                  {["uploading", "indexing"].includes(file.status) && (
                    <span className="working">
                      <LoaderCircle className="spin" size={15} />
                      {file.status === "indexing" ? "Indexing" : "Uploading"}
                    </span>
                  )}
                  <button
                    className="icon-btn"
                    title="Remove"
                    aria-label={`Remove ${file.file.name}`}
                    disabled={["uploading", "indexing"].includes(file.status)}
                    onClick={() => removeFile(file)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="upload-actions">
        <span><i /> <b>{readyCount} ready to use</b></span>
        <button
          className="primary large"
          disabled={readyCount === 0}
          onClick={onStart}
        >
          Open assistant <span>→</span>
        </button>
      </div>
    </main>
  );
}
