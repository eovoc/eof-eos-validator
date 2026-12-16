import {ValidationReport} from "./ValidationResult";

export interface Validator {

    validate(data: unknown, mandatoryProperties: string[]): Promise<ValidationReport>
}