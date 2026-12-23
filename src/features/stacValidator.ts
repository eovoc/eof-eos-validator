import { ErrorObject } from "ajv";
import validate, { StacValidationError, StacValidationReport } from "stac-node-validator";
import { ValidationReport,ValidationResult } from "../types/ValidationResult";

// The report shown on the STAC page also identifies the validated object,
// like STAC Browser does: its id, its type and its STAC version.
export interface StacReport extends ValidationReport {
  id: string | null;
  type: string | null;
  stacVersion: string | null;
}

function toErrorObject(error: StacValidationError): ErrorObject {
  return {
    keyword: (error.keyword as string) ?? "",
    instancePath: error.instancePath ?? "",
    schemaPath: (error.schemaPath as string) ?? "",
    params: (error.params as object) ?? {},
    message: error.message,
  } as ErrorObject;
}

const expectedErrorsMessages = new Map<string, string>([
  ["must have property product:timeliness when property product:timeliness_category is present", "test"]
]);

export function transformErrorMessage(stacValidationError: StacValidationError): StacValidationError{

    if(stacValidationError.message){
      const transformedErrorMessage = expectedErrorsMessages.get(stacValidationError.message);
      if(transformedErrorMessage){
        stacValidationError = { instancePath: stacValidationError.instancePath, message: transformedErrorMessage};
      }
    }

    return stacValidationError;
}


export function splitErrorsAndWarnings(errors: StacValidationError[]){
  const warnings: ErrorObject[] = [];
  const remainingErrors: typeof errors = [];

  for (const error of errors) {
    if (error.message && expectedErrorsMessages.has(error.message)) {
      warnings.push(toErrorObject(transformErrorMessage(error)));
    } else {
      remainingErrors.push(error);
    }
  }

  return { warnings, errors: remainingErrors };
}

function collectResults(report: StacValidationReport): ValidationResult[] {
  console.log("STAC Validation report: ",report);

  const results = [];

  if (report.skipped) {
    // e.g. no/unsupported stac_version, or an unsupported type (ItemCollection) -
    // core validation never ran, so report.results.core is empty and must not be read as "valid".
    results.push({schema: 'core', valid: false, errors: report.messages.map(message => toErrorObject({ message }))});
    return results;
  }

  results.push({schema: 'core', valid: report.results.core!.length < 1, errors : report.results.core!.map(toErrorObject)});

  for (const [extension, errors] of Object.entries(report.results.extensions ?? {})) {
    //TODO: filter known errors. TODO: use a better approcah to iterate only once ?
    // -> functions should process only 1 error at a time and call by a map/loop.
    const { warnings, errors: remainingErrors } = splitErrorsAndWarnings(errors);
    results.push({schema: extension, valid: remainingErrors.length < 1, errors: remainingErrors.map(toErrorObject), warnings: warnings});
  }

  if (report.children.length > 0) {
    results.push(...report.children.flatMap(collectResults));
  }

  console.log('results mapping:',results);
  return results;
}

export async function stacValidator(data: unknown): Promise<StacReport> {
  try {
    // stac-node-validator treats a string input as a file path/URL to fetch,
    // not as JSON text, so parse it ourselves first.
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    const stacReport = await validate(parsed, { strict: false });
    console.log("stac validation report: ",stacReport);
    const valid = stacReport.valid === true;
    const results = collectResults(stacReport);
    return { valid, results:results, id: stacReport.id, type: stacReport.type, stacVersion: stacReport.version };
  } catch (error) {
    const errors = [toErrorObject({ message: error instanceof Error ? error.message : String(error) })];
    return {
      valid: false,
      results: [{schema: "Internal error - validation could not be executed.", valid : false, errors}],
      id: null,
      type: null,
      stacVersion: null,
    };
  }
}
