import { extractEarthObservationMetadata, isZarrData } from "../src/utils/zarrUtil";

describe("isZarrData", () => {
  it("is true for an object carrying zarr_format", () => {
    expect(isZarrData({ zarr_format: 3, node_type: "group" })).toBe(true);
  });

  it("is true even when zarr_format is falsy", () => {
    expect(isZarrData({ zarr_format: 0 })).toBe(true);
  });

  it.each([
    ["a plain OGC document", { type: "Feature", id: "x" }],
    ["null", null],
    ["undefined", undefined],
    ["a string", "zarr_format"],
    ["a number", 3],
    ["an empty array", []],
  ])("is false for %s", (_label, value) => {
    expect(isZarrData(value)).toBe(false);
  });
});

describe("extractEarthObservationMetadata", () => {
  it("returns attributes.Earth_Observation_Metadata as-is", () => {
    const metadata = { id: "abc", type: "Feature" };
    const data = { zarr_format: 3, attributes: { Earth_Observation_Metadata: metadata, other: 1 } };

    expect(extractEarthObservationMetadata(data)).toBe(metadata);
  });

  it("returns the value even when it is not an object, leaving rejection to the schema", () => {
    expect(extractEarthObservationMetadata({ attributes: { Earth_Observation_Metadata: null } })).toBeNull();
  });

  it.each([
    ["null", null],
    ["a string", "not zarr"],
    ["an array", [{ attributes: { Earth_Observation_Metadata: {} } }]],
    ["an object without attributes", { zarr_format: 3 }],
    ["attributes that is null", { zarr_format: 3, attributes: null }],
    ["attributes that is an array", { zarr_format: 3, attributes: [] }],
    ["attributes without Earth_Observation_Metadata", { zarr_format: 3, attributes: { foo: 1 } }],
  ])("throws for %s", (_label, value) => {
    expect(() => extractEarthObservationMetadata(value)).toThrow(
      "Zarr data has no attributes.Earth_Observation_Metadata to validate"
    );
  });
});
