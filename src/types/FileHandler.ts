

export interface FileHandler {

    handleFile(f: File) : Promise<JSON>
}