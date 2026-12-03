import Ajv2019 from "ajv/dist/2019";
import addFormats from "ajv-formats";
import draft7MetaSchema from "ajv/dist/refs/json-schema-draft-07.json";
import {getValidationSchemaPath, STATIC_SCHEMAS} from "../utils/schemaUtil";

export const ajv = new Ajv2019({ allErrors: true, validateSchema: true, strict: true });
addFormats(ajv);

// Ajv2019 applies the 2019-09 vocabulary (incl. unevaluatedProperties) to every schema,
// but only knows the 2019-09 meta-schema: register draft-07 so "$schema": draft-07 schemas resolve.
ajv.addMetaSchema(draft7MetaSchema);

//Add schemas required by the main schema
const schemasReady: Promise<void> = (async () => {
  for (const path of STATIC_SCHEMAS) {
    try {
      const res = await fetch(path);
      if (!res.ok) continue;
      const schema = await res.json();
      try { ajv.addSchema(schema); } catch {}
    } catch {}
  }
})();

//Load the main schema.
const mainSchemaReady: Promise<any> = (async () => {
  const VALIDATION_SCHEMA = await getValidationSchemaPath();
  const res = await fetch(VALIDATION_SCHEMA);
  if (!res.ok) throw new Error(`Failed to load validation schema: ${res.status} ${res.statusText}`);
  return res.json();
})();

//Resolve the main schema once it and the schemas it references are loaded into ajv.
export async function getMainSchema(): Promise<any> {
  await schemasReady;
  return mainSchemaReady;
}
