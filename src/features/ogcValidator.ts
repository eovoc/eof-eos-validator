import {ErrorObject} from "ajv/dist/2019";
import {ValidationReport} from "../types/ValidationResult";
import {Validator} from "../types/Validator";
import {getConfig} from "../config";
import {enforcePropertyAsMandatory, getValidationSchemaPath, JsonSchema} from "../utils/schemaUtil";
import {ajv, getMainSchema} from "./ogcSchemaLoader";

function buildValidationReport(errors: null | undefined | ErrorObject[]){

  let isValid = false;
  if(errors === null || errors === undefined || errors?.length === 0){
    isValid = true;
    errors = [];
  }

  return { isValid: isValid,errors: errors, warnings: []};
}

//Build the schema used for validation when user-defined mandatory properties are set: the main schema
//with those properties added as required. Returns null when there is no mandatory property.
export async function buildCustomSchema(mandatoryProperties: string[] = []): Promise<JsonSchema | null> {
  return mandatoryProperties.length > 0 ? enforcePropertyAsMandatory(mandatoryProperties) : null;
}

export class OgcValidator implements Validator {

  async validate(data: unknown, mandatoryProperties: string[] = []): Promise<ValidationReport> {

    const mainSchema = await getMainSchema();
    const { ogcValidationMode } = await getConfig();

    //Use a schema with the user-defined mandatory properties added as required, if any.
    const customSchema = await buildCustomSchema(mandatoryProperties);
    console.log("Mandatory properties:", mandatoryProperties);

    const validate = ajv.compile(customSchema ?? mainSchema);
    validate(data);
    //The custom schema is rebuilt on each validation: drop it from the ajv cache.
    if (customSchema) ajv.removeSchema(customSchema);

    const validationReport = buildValidationReport(validate.errors);

    const result = { valid: validationReport.isValid, schema: await getValidationSchemaPath(), errors: validationReport.errors ?? null, warnings : validationReport.warnings};
    return { valid:validationReport.isValid, results: [result]};
  }
}

export const ogcValidator: Validator = new OgcValidator();


// type OgcValidationReport = {
//   isValid: boolean
//   errors : ErrorObject[],
//   warnings : ErrorObject[]
// }
// //Function used to filter erros based on validation mode. The goal is to show additional-rules errors as warnings or not show those errors at all.
// function filterErrors(allErrors: null | undefined | ErrorObject[], validationMode : OgcValidationMode): OgcValidationReport{
//   let isValid = false;
//   let errors: ErrorObject[] = [];
//   let warnings : ErrorObject[] = [];
//   const errorsToExtract = '#/definitions/additional-rules/';
//
//   if(allErrors && validationMode === OgcValidationMode.Strict){
//     console.log("No filtering: all errors are considered as errors. No warnings.");
//     errors = allErrors;
//
//   } else if(allErrors && validationMode === OgcValidationMode.Normal) {
//     console.log("Treat errors that  match additionalRules as warnings");
//     const partitionedErrors = partitionErrorsBySchemaPath(allErrors, errorsToExtract);
//     errors = partitionedErrors.kept;
//     warnings = partitionedErrors.removed;
//
//   }else{
//     console.log("bypass");
//     if(allErrors){
//       errors = allErrors;
//     }
//   }
//
//   if(errors === null || errors === undefined || errors?.length === 0){
//     isValid = true;
//   }
//
//   console.log("Is Valid:",isValid);
//   console.log('Errors :', errors);
//   console.log('Warnings :', warnings);
//   return { isValid: isValid,errors: errors, warnings: warnings};
// }

