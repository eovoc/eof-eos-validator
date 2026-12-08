import {ValidationReport} from "../types/ValidationResult";
import { OgcValidator } from "./ogcValidator";
import {Validator} from "../types/Validator";
import { extractEarthObservationMetadata } from "../utils/zarrUtil";


export class ZarrValidator implements Validator {

    ogcValidator: OgcValidator = new OgcValidator();

    async validate(data: unknown, mandatoryProperties: string[] = []): Promise<ValidationReport> {

        console.log("Processing zarr data");
        const contentToValidate = extractEarthObservationMetadata(data);
        console.log("zarr content: ",contentToValidate);

        return  this.ogcValidator.validate(contentToValidate,mandatoryProperties);
    }

}