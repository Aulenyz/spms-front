import imageCompression, {Options} from 'browser-image-compression';
import {Optional} from "../domain/types/steoreotype.ts";


const options: Options = {
    maxSizeMB: 1, // Target file size in MB
    useWebWorker: true, // Enable web worker for faster processing
};

export const compress = async (file: File): Promise<File> => {
    // Compress the file
    const compressed: File = await imageCompression(file, options);
    // Sanitizes the filename to prevent ilegal characters
    const filename: string = sanitizeFilename(compressed.name);
    // returns the resulting file with new name, keeping the image type (the upload endpoint rejects untyped files)
    return new File([compressed], filename, {type: compressed.type || file.type});
};

export const sanitizeFilename = (filename: string) => {
    const extension: Optional<string> = filename.includes('.') ? filename.split('.').pop() : '';
    const name: string = filename.replace(/\.[^/.]+$/, ''); // Remove extension
    const sanitized: string = name.replace(/[\/\\:*?"<>|]/g, '_').trim(); // Replace illegal characters
    return extension ? `${sanitized}.${extension}` : sanitized;
};
/** Descarga un archivo recibido del servidor (por ejemplo, un Excel) con el nombre indicado. */
export const downloadFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = sanitizeFilename(filename);
    link.click();
    URL.revokeObjectURL(url);
};
