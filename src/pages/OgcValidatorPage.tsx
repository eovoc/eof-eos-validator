import {useCallback, useEffect, useMemo, useState} from "react";
import { useNavigate } from "react-router";
import { buildCustomSchema, OgcValidator } from "../features/ogcValidator";
import { ZarrValidator} from "../features/zarrValidator";
import FileUploadCard from "../components/FileUploadCard";
import {ValidationReport} from "../types/ValidationResult";
import {useJsonFile} from "../context/JsonFileContext";
import {useSettings} from "../context/SettingsContext";
import ValidationReportPanel from "../components/ValidationReportPanel";
import ExampleSelector from "../components/ExampleSelector";
import {toJsonDataUrl} from "../utils/jsonUtil";
import {loadSchema} from "../utils/schemaUtil";
import {isZarrData} from "../utils/zarrUtil";

// data: URL of the default schema. Loaded once for the whole application: the page
// reads it in a state (see below), because assigning a module variable does not re-render.
const defaultSchemaUrlReady: Promise<string> = loadSchema().then(toJsonDataUrl);

function Documentation({dqcSchemaUrl, mdjSchemaUrl,defaultSchemaUrl, customSchemaUrl}: {dqcSchemaUrl: string,mdjSchemaUrl: string, defaultSchemaUrl: string | null, customSchemaUrl: string | null }){

  return(
      <>
        <h2>References</h2>
        <ul>
          <li>
            <a href="https://eof-eos.io.esa.int/eopf-eos/data-model/6-metadata.html" target="_blank" rel="noreferrer">EO Metadata</a>
          </li>
          <li>
            <a href="https://emc.spacebel.be/eof-eos/thesaurus/en/" target="_blank" rel="noreferrer">EOF-EOS Thesaurus</a>
          </li>
          {defaultSchemaUrl && <li>EOPF-EOS Metadata Schema (default)
            [ <a href={defaultSchemaUrl} download="eof-eos-schema.json">Download</a> | <a href="https://eovoc.github.io/schema-viewer?schema=https%3A%2F%2Feovoc.github.io%2Feof-eos-validator%2Fschemas%2Feof-eos-schema-strict.json" target="_blank" rel="noreferrer">Viewer</a> ]
          </li>}
          {customSchemaUrl && <li>EOPF-EOS Metadata Schema (custom)
            [ <a href={customSchemaUrl} download="eof-eos-schema-customized.json">Download</a> | <a href={"https://eovoc.github.io/schema-viewer/#schema="+customSchemaUrl} target="_blank" rel="noreferrer">Viewer</a> ]
          </li>}
          <li>
            ISO 19115-4 Data Quality Metadata Schema (dqc.json) [ <a href={dqcSchemaUrl} download="dqc.json">Download</a> | <a href={"https://eovoc.github.io/schema-viewer/#schema="+encodeURI(dqcSchemaUrl)} target="_blank" rel="noreferrer">Viewer</a> ]
          </li>
          <li>
            ISO 19115-4 Resource Lineage Metadata Schema (mdj.json) [ <a href={mdjSchemaUrl} download="mdj.json">Download</a> | <a href={"https://eovoc.github.io/schema-viewer/#schema="+encodeURI(mdjSchemaUrl)} target="_blank" rel="noreferrer">Viewer</a> ]
          </li>
        </ul>
        <br/>
     </>
  );
}

export default function OgcValidatorPage() {
  const { content, setContent } = useJsonFile();
  const { settings } = useSettings();

  const [result, setResult] = useState<ValidationReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  // FileUploadCard reads the content only when it is created: a new key
  // recreates it, so that a loaded example replaces the text of the editor.
  const [editorKey, setEditorKey] = useState(0);
  // data: URL of the custom schema (main schema + user-defined mandatory properties), if any.
  const [customSchemaUrl, setCustomSchemaUrl] = useState<string | null>(null);
  const [defaultSchemaUrl, setDefaultSchemaUrl] = useState<string | null>(null);
  const [dqcSchemaUrl] = useState("https://eovoc.github.io/eof-eos-validator/schemas/dqc.json");
  const [mdjSchemaUrl] = useState("https://eovoc.github.io/eof-eos-validator/schemas/mdj.json");

  const ready = content !== null && !parseError;
  let navigate = useNavigate();

  const zarrValidator = new ZarrValidator();
  const ogcValidator = new OgcValidator();

  useEffect(() => {
    let cancelled = false;
    defaultSchemaUrlReady
      .then((url) => {
        if (!cancelled) setDefaultSchemaUrl(url);
      })
      .catch((e: unknown) => console.error("[validator] failed to load the default schema", e));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    buildCustomSchema(settings?.requiredProperties ?? [])
      .then((schema) => {
        if (cancelled || !schema) return;
        setCustomSchemaUrl(toJsonDataUrl(schema));
      })
      .catch((e: unknown) => console.error("[validator] failed to build custom schema", e));
    return () => {
      cancelled = true;
      setCustomSchemaUrl(null);
    };
  }, [settings]);

  //Reset validation result when content has changed.
  useEffect(() => {
    setResult(null);
  }, [content, settings]);


  const handleExample =  useCallback((example: unknown)=> { {
    setParseError(null);
    setContent(example);
    setEditorKey((key) => key + 1);
  }},[setParseError,setContent,setEditorKey]);

  const handleValidate = useCallback(async (): Promise<void> => {

    setLoading(true);
    setResult(null);
    setRuntimeError(null);
    console.log("[validator] starting validation");
    try {

      const isZarrContent = isZarrData(content);
      const result = isZarrContent
          ? await zarrValidator.validate(content, settings?.requiredProperties ?? [])
          : await ogcValidator.validate(content, settings?.requiredProperties ?? []);
      console.log("[validator] done", result);
      setResult(result);

    } catch (e) {
      console.error("[validator] error", e);
      setRuntimeError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [content,settings,ogcValidator,zarrValidator,setLoading,setResult,setRuntimeError]);

  return (
    <>
        <div className="toolbar">
            <ExampleSelector onLoad={ (example)=>handleExample(example)} />
            <div className="toolbar-settings">{settings?.name} {settings?.version}</div>
        </div>

      <div className="upload-grid">
        <FileUploadCard
          key={editorKey}
          label=""
          hint="A JSON file"
          icon="📄"
          content={content}
          setContent={setContent}
          setError={setParseError}
          accept=".json,application/json"
        />
      </div>

      <div className="button-grid">
        <button className="primary-btn" onClick={handleValidate} disabled={!ready || loading}>
          {loading ? "Fetching referenced schemas…" : "Validate"}
        </button>

        {/*id results defined and valid button is not disabled di*/}
        <button className="primary-btn"
                disabled={!(result ? result.valid : false)}
                onClick={() => {navigate("/converter")}}>

          {loading ? "Fetching referenced schemas…" : "Convert"}
        </button>
      </div>

      {runtimeError && <div className="parse-error">⚠ {runtimeError}</div>}
      {parseError && <div className="parse-error">⚠ {parseError}</div>}

      {(result && !parseError)&& (
              <>
                <h2>Validation Report</h2>
                <ValidationReportPanel report={result}
                                       validTitle="Valid EOPF-EOS Metadata"
                                       invalidTitle="Invalid EOPF-EOS Metadata"/>
              </>
      )}

      <Documentation dqcSchemaUrl={dqcSchemaUrl}
                     mdjSchemaUrl={mdjSchemaUrl}
                     defaultSchemaUrl={defaultSchemaUrl}
                     customSchemaUrl={customSchemaUrl}/>
    </>
  );
}
