import { splitErrorsAndWarnings } from "../src/features/stacValidator";

// The type is declared in an ambient `declare module` (src/types), which can't be imported by path.
type StacValidationError = Parameters<typeof splitErrorsAndWarnings>[0][number];

//TEST
jest.mock("stac-node-validator", () => ({ __esModule: true, default: jest.fn() }));

const TIMELINESS_MESSAGE =
    "must have property product:timeliness when property product:timeliness_category is present";
const TIMELINESS_WARNING_MESSAGE =
    "product:timeliness should be present when product:timeliness_category is present";

describe("splitErrorsAndWarnings", () => {
    it("returns empty warnings and errors for an empty input", () => {
        expect(splitErrorsAndWarnings([])).toEqual({ warnings: [], errors: [] });
    });

    it("moves only the expected error to the warnings, with its new message", () => {
        const expected: StacValidationError = {
            keyword: "dependentRequired",
            instancePath: "/properties",
            schemaPath: "#/dependentRequired",
            params: { property: "product:timeliness_category", missingProperty: "product:timeliness" },
            message: TIMELINESS_MESSAGE,
        };
        const other: StacValidationError = {
            keyword: "required",
            instancePath: "",
            schemaPath: "#/required",
            params: { missingProperty: "id" },
            message: "must have required property 'id'",
        };

        const { warnings, errors } = splitErrorsAndWarnings([other, expected]);

        expect(errors).toEqual([other]);
        expect(warnings).toEqual([
            {
                keyword: "dependentRequired",
                instancePath: "/properties",
                schemaPath: "#/dependentRequired",
                params: { property: "product:timeliness_category", missingProperty: "product:timeliness" },
                message: TIMELINESS_WARNING_MESSAGE,
            },
        ]);
    });

    it("keeps all errors when none match the expected messages", () => {
        const input: StacValidationError[] = [
            { message: "must have required property 'id'" },
            { message: "must be string" },
        ];

        const { warnings, errors } = splitErrorsAndWarnings(input);

        expect(warnings).toEqual([]);
        expect(errors).toEqual(input);
    });

    it("keeps errors without a message", () => {
        const input: StacValidationError[] = [{ instancePath: "/properties" }];

        const { warnings, errors } = splitErrorsAndWarnings(input);

        expect(warnings).toEqual([]);
        expect(errors).toEqual(input);
    });

    it("does not change the input error", () => {
        const input: StacValidationError = { message: TIMELINESS_MESSAGE };

        splitErrorsAndWarnings([input]);

        expect(input.message).toBe(TIMELINESS_MESSAGE);
    });

    it("does not match messages that are names of built-in object properties", () => {
        const input: StacValidationError[] = [{ message: "toString" }, { message: "constructor" }];

        const { warnings, errors } = splitErrorsAndWarnings(input);

        expect(warnings).toEqual([]);
        expect(errors).toEqual(input);
    });

});

