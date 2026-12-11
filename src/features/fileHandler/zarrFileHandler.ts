import JSZip from "jszip";
import {FileHandler} from "../../types/FileHandler";

const ZARR_JSON = "zarr.json";

export class ZarrFileHandler implements FileHandler {

    /**
     * Reads the root zarr.json of a zipped Zarr store and returns its parsed content.
     * Rejects with a user-facing message if the file is not a zip, has no root zarr.json,
     * or the zarr.json is not valid JSON.
     */
    async handleFile(f: File): Promise<unknown> {
        let zip: JSZip;
        try {
            zip = await JSZip.loadAsync(f);
        } catch (error) {
            throw new Error(`"${f.name}" is not a readable zip file: ${errorMessage(error)}`);
        }

        const entry = findRootZarrJson(Object.values(zip.files).filter((e) => !e.dir), f.name);
        const text = await entry.async("string");
        try {
            return JSON.parse(text);
        } catch {
            throw new Error(`"${entry.name}" in "${f.name}" is not valid JSON.`);
        }
    }
}

// The root zarr.json is the shallowest one: at the top of the zip, or in the single
// top folder a zipped "product.zarr" directory usually has.
function findRootZarrJson(entries: JSZip.JSZipObject[], zipName: string): JSZip.JSZipObject {
    const candidates = entries.filter(
        (e) => (e.name === ZARR_JSON || e.name.endsWith("/" + ZARR_JSON))
            && !e.name.startsWith("__MACOSX/")
    );
    if (candidates.length === 0) {
        throw new Error(`"${zipName}" contains no ${ZARR_JSON}.`);
    }
    const depth = (e: JSZip.JSZipObject) => e.name.split("/").length;
    const minDepth = Math.min(...candidates.map(depth));
    const roots = candidates.filter((e) => depth(e) === minDepth);
    if (roots.length > 1) {
        throw new Error(
            `"${zipName}" has several root ${ZARR_JSON} files: ${roots.map((e) => e.name).join(", ")}.`
        );
    }
    return roots[0];
}

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}
