import { ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import type { Caller } from "./shared";

/**
 * ChatGPT replaces an attached file with this object. Its rules require exactly these four
 * properties, with only the first two required; supabase/functions/mcp/fileInputs.ts announces
 * every input that has this shape.
 */
export const fileInput = z.object(
  {
    download_url: z.string().describe("Temporary https link to the file, supplied by the app the file was attached in."),
    file_id: z.string().describe("The file's id in the app it was attached in."),
    mime_type: z.string().optional(),
    file_name: z.string().optional(),
  },
  { error: "The file did not arrive. Ask the user to attach it again in ChatGPT on the web, or to upload it on the record's page in MaintenEase." },
);
export type FileInput = z.infer<typeof fileInput>;

const starts = (bytes: Uint8Array, ...signature: number[]) => signature.every((byte, i) => bytes[i] === byte);
const ascii = (bytes: Uint8Array, from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));

export interface FileType {
  ext: string;
  mime: string;
}

/** Images are identified by their contents, never by the name or type the sender claims. */
export function imageType(bytes: Uint8Array): FileType | null {
  if (starts(bytes, 0xff, 0xd8, 0xff)) return { ext: "jpg", mime: "image/jpeg" };
  if (starts(bytes, 0x89, 0x50, 0x4e, 0x47)) return { ext: "png", mime: "image/png" };
  if (ascii(bytes, 0, 4) === "GIF8") return { ext: "gif", mime: "image/gif" };
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}

const OFFICE = "application/vnd.openxmlformats-officedocument";
const DOCUMENTS: Record<string, { mime: string; kind: "zip" | "ole" | "text" }> = {
  docx: { mime: `${OFFICE}.wordprocessingml.document`, kind: "zip" },
  xlsx: { mime: `${OFFICE}.spreadsheetml.sheet`, kind: "zip" },
  doc: { mime: "application/msword", kind: "ole" },
  xls: { mime: "application/vnd.ms-excel", kind: "ole" },
  csv: { mime: "text/csv", kind: "text" },
  txt: { mime: "text/plain", kind: "text" },
};

/** Accepts the same document types as the app's upload page. */
export function documentType(bytes: Uint8Array, fileName?: string, mimeType?: string): FileType | null {
  const image = imageType(bytes);
  if (image) return image.ext === "gif" ? null : image;
  if (ascii(bytes, 0, 4) === "%PDF") return { ext: "pdf", mime: "application/pdf" };
  const named = fileName?.split(".").pop()?.toLowerCase() ?? "";
  const claimed = mimeType?.split(";")[0].trim().toLowerCase();
  const ext = DOCUMENTS[named] ? named : Object.keys(DOCUMENTS).find((key) => DOCUMENTS[key].mime === claimed);
  // A known but different extension, such as .html, is not rescued by the claimed type.
  if (!ext || (fileName?.includes(".") && ext !== named)) return null;
  const { mime, kind } = DOCUMENTS[ext];
  const matches =
    kind === "zip" ? starts(bytes, 0x50, 0x4b) : kind === "ole" ? starts(bytes, 0xd0, 0xcf, 0x11, 0xe0) : !bytes.subarray(0, 4096).includes(0);
  return matches ? { ext, mime } : null;
}

/** Only ordinary public https sites may be fetched, so a link cannot reach internal services. */
export function publicUrl(value: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ToolError(
      "No downloadable link arrived for this file. Some phone apps do not send one: ask the user to attach it in ChatGPT on the web, or upload it on the record's page in MaintenEase.",
    );
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  const isAddress = /^[\d.]+$/.test(host) || host.startsWith("[");
  const isInternal = !host.includes(".") || /\.(local|localhost|internal|lan|home|arpa)$/.test(host);
  if (url.protocol !== "https:" || url.port || url.username || url.password || isAddress || isInternal) {
    throw new ToolError("The file link must be a public https link.");
  }
  return url;
}

/** Downloads a file, re-checking every redirect and stopping as soon as it is too large. */
export async function download(link: string, maxBytes: number, signal?: AbortSignal): Promise<Uint8Array> {
  const limit = AbortSignal.timeout(30_000);
  const stop = signal ? AbortSignal.any([signal, limit]) : limit;
  const tooLarge = () => new ToolError(`The file is larger than ${maxBytes / 1024 / 1024} MB.`);
  try {
    let url = publicUrl(link);
    for (let hop = 0; hop < 4; hop++) {
      const response = await fetch(url, { redirect: "manual", signal: stop });
      const next = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && next) {
        await response.body?.cancel();
        url = publicUrl(new URL(next, url).href);
        continue;
      }
      if (!response.ok || !response.body) {
        await response.body?.cancel();
        throw new ToolError("The file link has expired or cannot be opened. Attach the file again and retry.");
      }
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxBytes) {
          await reader.cancel();
          throw tooLarge();
        }
        chunks.push(value);
      }
      if (!size) throw new ToolError("The file is empty.");
      const bytes = new Uint8Array(size);
      let at = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, at);
        at += chunk.byteLength;
      }
      return bytes;
    }
    throw new ToolError("The file link redirects too many times.");
  } catch (error) {
    if (error instanceof ToolError) throw error;
    throw new ToolError("The file could not be downloaded. Attach it again and retry.");
  }
}

/** Uploads the file, then saves its record; the upload is taken back if the record is refused. */
export async function store<T>(
  { sb }: Caller,
  bucket: string,
  path: string,
  bytes: Uint8Array,
  mime: string,
  saveRecord: () => PromiseLike<{ data: T; error: { message: string; code?: string } | null }>,
): Promise<T> {
  const { error } = await sb.storage.from(bucket).upload(path, bytes, { contentType: mime, upsert: false });
  if (error) throw new ToolError(`The file could not be stored: ${error.message}`);
  const saved = await saveRecord();
  if (saved.error) {
    await sb.storage.from(bucket).remove([path]);
    throw new ToolError(`The file could not be saved: ${saved.error.message}`);
  }
  return saved.data;
}

/** Uses the type found in the contents, so a misnamed file still opens correctly. */
export const withExtension = (fileName: string | undefined, fallback: string, ext: string) => {
  const name = (fileName?.split(/[\\/]/).pop()?.trim() || fallback).slice(0, 200);
  const current = name.split(".").pop()?.toLowerCase();
  if (current === ext || (ext === "jpg" && current === "jpeg")) return name;
  return `${name.replace(/\.[a-z0-9]{1,5}$/i, "")}.${ext}`;
};
