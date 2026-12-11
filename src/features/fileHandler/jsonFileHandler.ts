import {FileHandler} from "../../types/FileHandler";

export class JsonFileHandler implements FileHandler {

    /**
     * Reads a JSON file and returns its parsed content.
     * Rejects with a user-facing message if the file cannot be read or is not valid JSON.
     */
    async handleFile(f: File): Promise<unknown> {
        const text = await readAsText(f);
        try {
            return JSON.parse(text);
        } catch {
            throw new Error(`"${f.name}" is not valid JSON.`);
        }
    }

}

// FileReader rather than File.text(): the jsdom used by the Jest tests does not implement Blob.text().
function readAsText(f: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error(`"${f.name}" could not be read.`));
        reader.readAsText(f);
    });
}
