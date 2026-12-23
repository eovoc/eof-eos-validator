import {useContext, useState, useEffect, useCallback} from "react";
import { JsonFileContext } from "../App";
import Editor from "@monaco-editor/react";
import {convert} from "../services/stacConverter";
import {StacReport, stacValidator} from "../features/stacValidator";
import StacValidationReport from "../components/StacValidationReport";
import {extractEarthObservationMetadata, isZarrData} from "../utils/zarrUtil";

export default function StacConverterPage() {
  const { content } = useContext(JsonFileContext)!;
  const [stacContent, setStacContent] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<String | null>(null);
  const [validationResult, setValidationResult] = useState<StacReport | null>(null);

  useEffect(() => { handleConvert(); }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  const handleConvert= useCallback(async (): Promise<void> => {
    if (!content) return;
    setLoading(true);
    setError(null);
    setStacContent(undefined);
    try {

      let data;
      if(isZarrData(content)){
        data = extractEarthObservationMetadata(content);
      }else{
        data = content;
      }

      let conversionResult = await convert(data);
      if(conversionResult.result != null){
        setStacContent(conversionResult.result)
      }else{
        setError(conversionResult.error === null ? null :conversionResult.error.message);
      }

    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  },[content,setLoading,setError,setStacContent]);

  const handleDownload = useCallback( ()=>{
    if (!stacContent) return;
    const blob = new Blob([stacContent], { type: "application/geo+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stac.json";
    a.click();
    URL.revokeObjectURL(url);
  },[stacContent])

  const handleValidate = useCallback(async (): Promise<void> => {
    if (!stacContent) return;
    setValidationResult(null);
    console.log("[validator] starting validation");
    try {
      const result = await stacValidator(stacContent);
      setValidationResult(result);
      console.log("[validator] done", result);

    } catch (e) {
      console.error("[validator] error", e);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [stacContent,setValidationResult,setError,setLoading]);

  return (
    <>
      {loading ? (<p> Loading ...</p>): (<p>STAC Representation</p>)}

      <div className="upload-grid">
        {content ? (
          <div className="upload-paste-area">
            <Editor
              className="editor"
              language="json"
              value={stacContent}
              options={{
                automaticLayout: true,
                readOnly: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                tabSize: 2,
              }}
            />
          </div>
        ) : (
          <p>No JSON loaded yet. Upload or paste an EOPF-EOS metadata file first.</p>
        )}
      </div>

      <div className="button-grid">
        <button className="primary-btn" disabled={!stacContent} onClick={handleValidate}>
          Validate
        </button>

        <button className="primary-btn" disabled={!stacContent} onClick={handleDownload}>
          Download
        </button>
      </div>

      {error && <div className="parse-error">⚠ {error}</div>}

      {validationResult && (
          <>
            <h2>Validation Report</h2>
            <StacValidationReport report={validationResult} />
          </>
        )}
    </>
  );
}
