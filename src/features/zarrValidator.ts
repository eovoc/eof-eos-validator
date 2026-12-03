import {ValidationReport} from "../types/ValidationResult";
import { ogcValidator } from "./ogcValidator";
import {Validator} from "../types/Validator";


export class ZarrValidator implements Validator {

    async validate(data: unknown, mandatoryProperties: string[] = []): Promise<ValidationReport> {
        return  ogcValidator.validate(data,mandatoryProperties);
    }
}