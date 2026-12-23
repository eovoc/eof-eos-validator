import {ReactNode, useCallback} from "react";
import {prettyPrint} from "../utils/jsonUtil";

export default function DownloadJsonButton(
    {
        children,
        filename,
        content,
        accept,
        disabled,
    }: {
        children: ReactNode;
        filename: string;
        content: unknown;
        accept: string;
        disabled: boolean;
    }) {

    const  handleDownload = useCallback(()=> {

        // A string is already serialized JSON: stringifying it again would escape it.
        const text = typeof content === "string" ? content : prettyPrint(content);
        const blob = new Blob([text], { type: accept });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    },[content, accept, filename]);

    return (
        <button className="primary-btn" onClick={handleDownload} disabled={disabled}>
            {children}
        </button>
            );
}