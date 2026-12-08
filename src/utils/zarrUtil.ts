//Get attributes.Earth_Observation_Metadata from zarr metadata, the part validated against the OGC schema.
export function extractEarthObservationMetadata(data: unknown): unknown {
    const attributes = isRecord(data) ? data["attributes"] : undefined;
    if (!isRecord(attributes) || !("Earth_Observation_Metadata" in attributes)) {
        throw new Error("Zarr data has no attributes.Earth_Observation_Metadata to validate");
    }
    return attributes["Earth_Observation_Metadata"];
}

export function isZarrData(data: unknown): boolean {
    //If object contains property "zarr_format", consider it is some ZARR data.
    return typeof data === "object" && data !== null && "zarr_format" in data;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}