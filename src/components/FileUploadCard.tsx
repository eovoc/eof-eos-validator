import { useState, useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";
import { prettyPrint } from "../utils/jsonUtil";
import { JsonFileHandler } from "../features/fileHandler/jsonFileHandler";
import { ZarrFileHandler } from "../features/fileHandler/zarrFileHandler";
import { FileHandler } from "../types/FileHandler";

const jsonFileHandler = new JsonFileHandler();
const zarrFileHandler = new ZarrFileHandler();

// A .zip file is a zipped Zarr store; any other file is read as JSON.
function fileHandlerFor(f: File): FileHandler {
  return f.name.toLowerCase().endsWith(".zip") ? zarrFileHandler : jsonFileHandler;
}

function FileUploadCard({
  label,
  hint,
  icon,
  content,
  setContent,
  setError,
  accept,
}: {
  label: string;
  hint: string;
  icon: string;
  content: unknown;
  setContent: (c: unknown | null) => void;
  setError: (c: string | null) => void;
  accept: string;
}) {
  const [mode, setMode] = useState<"file" | "paste">("paste");
  const [file, setFile] = useState<File | null>(null);
  // const [content, setContent] = useState<unknown>(null);
  const [editorText, setEditorText] = useState(content != null ? prettyPrint(content) : "");
  // The file whose read is in progress: a read that finishes after another file was chosen is ignored.
  const pendingFile = useRef<File | null>(null);

  //Effect used to update EditJson tab after uploading a JSON file.
  // When a file is successfully parsed, switch to the editor tab and show the content.
  // Guard on `file` so this doesn't fire when content was set via the editor.
  useEffect(() => {
    if (file !== null && content !== null) {
      setEditorText(prettyPrint(content));
      setMode("paste");
    }
  }, [file, content]);

  function switchMode(newMode: "file" | "paste") {
    if (newMode === mode) return;
    setMode(newMode);
  }

  async function handleFile(f: File | null) {
    pendingFile.current = f;
    setFile(f);
    setContent(null);
    setError(null);
    if (!f) return;
    try {
      const parsed = await fileHandlerFor(f).handleFile(f);
      if (pendingFile.current !== f) return;
      setContent(parsed);
    } catch (error) {
      if (pendingFile.current !== f) return;
      setError(error instanceof Error ? error.message : String(error));
    }
  }

  function handleText(text: string) {
    pendingFile.current = null;
    setFile(null);
    setError(null);
    if (!text.trim()) {
      setContent(null);
      return;
    }
    try {
      setContent(JSON.parse(text));
    } catch(error){
      setContent(null);
      setError("Pasted text is not valid JSON."+error);
    }
  }

  function handleEditorChange(value: string | undefined) {
    const text = value ?? "";
    setEditorText(text);
    handleText(text);
  }

  const hasContent = mode === "file" ? !!file : !!editorText;

  return (
    <div className={`upload-card ${hasContent ? "has-file" : ""}`}>
      {/* Buttons */}
      <div className="upload-tabs">
        <button
          className={`upload-tab ${mode === "file" ? "active" : ""}`}
          onClick={() => switchMode("file")}
          type="button"
        >
          Upload EOPF-EOS metadata file
        </button>
        <button
          className={`upload-tab ${mode === "paste" ? "active" : ""}`}
          onClick={() => switchMode("paste")}
          type="button"
        >
          Edit EOPF-EOS metadata (JSON)
        </button>
      </div>

      {/* Upload/Edit area */}
      {mode === "file" ? (
        <div className="upload-file-area">
          <input
            type="file"
            accept={accept}
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
          <div className="upload-icon">{icon}</div>
          <div className="upload-label">{label}</div>
          <div className="upload-hint">{hint}</div>
          {file && <div className="file-name">{file.name}</div>}
        </div>
      ) : (
        <div className="upload-paste-area">
          <div className="upload-label">{label}</div>
          <Editor
            className="editor"
            language="json"
            value={editorText}
            onChange={handleEditorChange}
            options={{
              automaticLayout: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              formatOnPaste: true,
              tabSize: 2,
            }}
          />
        </div>
      )}
    </div>
  );
}

export default FileUploadCard;
