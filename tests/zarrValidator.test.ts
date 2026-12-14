import fs from "fs";
import path from "path";
import validExample from "./__fixtures__/ogc/valid-eof-eos-example.json";
import invalidExample from "./__fixtures__/ogc/invalid-eof-eos-example.json";
import type { ZarrValidator } from "../src/features/zarrValidator";

// Same real-schema, no-mocking setup as ogcValidator.test.ts: fetch() is
// pointed at the on-disk public/ folder so the OGC validator wrapped by
// ZarrValidator loads the genuine eof-eos-schema.json and its refs.
jest.setTimeout(30000);

function fileFetch(publicDir: string) {
  return async (input: unknown) => {
    const url = typeof input === "string" ? input : String(input);
    const filePath = path.join(publicDir, url.replace(/^\/+/, ""));
    try {
      const contents = await fs.promises.readFile(filePath, "utf8");
      return { ok: true, status: 200, statusText: "OK", json: async () => JSON.parse(contents) };
    } catch {
      return { ok: false, status: 404, statusText: "Not Found", json: async () => { throw new Error("no body"); } };
    }
  };
}

// Wrap an EOF-EOS document the way a Zarr group's zarr.json carries it.
function asZarr(earthObservationMetadata: unknown) {
  return {
    zarr_format: 3,
    node_type: "group",
    attributes: { Earth_Observation_Metadata: earthObservationMetadata },
  };
}

// Instantiated in beforeAll: ogcSchemaLoader (imported through zarrValidator)
// fetches schemas at import time, so it must load after the fetch mock.
let zarrValidator: ZarrValidator;

beforeAll(async () => {
  (global as any).fetch = fileFetch(path.join(__dirname, "..", "public"));
  const { ZarrValidator } = await import("../src/features/zarrValidator");
  zarrValidator = new ZarrValidator();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("ZarrValidator (real EOF-EOS schema, no mocking)", () => {
  it("validates Zarr data whose Earth_Observation_Metadata is a valid EOF-EOS document", async () => {
    const result = await zarrValidator.validate(asZarr(validExample));

    expect(result.valid).toBe(true);
    expect(result.results[0].errors!.length).toBe(0);
  });

  it("flags Zarr data whose Earth_Observation_Metadata is missing a required field (id)", async () => {
    const result = await zarrValidator.validate(asZarr(invalidExample));

    expect(result.valid).toBe(false);
    expect(result.results[0].errors?.some((e) => e.params?.missingProperty === "id")).toBe(true);
  });

  it("gives the same report as validating the embedded document directly with the OGC validator", async () => {
    const viaZarr = await zarrValidator.validate(asZarr(invalidExample));
    const direct = await zarrValidator.ogcValidator.validate(invalidExample);

    expect(viaZarr).toEqual(direct);
  });

  it("ignores Zarr-level keys outside attributes.Earth_Observation_Metadata", async () => {
    const data = { ...asZarr(validExample), consolidated_metadata: { kind: "inline", metadata: {} } };
    (data.attributes as any).unrelated_attribute = { anything: true };

    const result = await zarrValidator.validate(data);

    expect(result.valid).toBe(true);
  });

  it("rejects Zarr data that has no attributes.Earth_Observation_Metadata", async () => {
    await expect(zarrValidator.validate({ zarr_format: 3, node_type: "group", attributes: {} })).rejects.toThrow(
      "Zarr data has no attributes.Earth_Observation_Metadata to validate"
    );
  });
});

describe("ZarrValidator delegation to the OGC validator", () => {
  it("passes only the extracted metadata and the mandatory properties", async () => {
    const report = { valid: true, results: [] };
    const spy = jest.spyOn(zarrValidator.ogcValidator, "validate").mockResolvedValue(report);
    const metadata = { id: "abc" };

    const result = await zarrValidator.validate(asZarr(metadata), ["properties.title"]);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(metadata, ["properties.title"]);
    expect(result).toBe(report);
  });

  it("defaults mandatory properties to an empty list", async () => {
    const spy = jest
      .spyOn(zarrValidator.ogcValidator, "validate")
      .mockResolvedValue({ valid: true, results: [] });

    await zarrValidator.validate(asZarr({ id: "abc" }));

    expect(spy).toHaveBeenCalledWith({ id: "abc" }, []);
  });

  it("does not call the OGC validator when the metadata cannot be extracted", async () => {
    const spy = jest.spyOn(zarrValidator.ogcValidator, "validate");

    await expect(zarrValidator.validate({ zarr_format: 3 })).rejects.toThrow();
    expect(spy).not.toHaveBeenCalled();
  });
});
