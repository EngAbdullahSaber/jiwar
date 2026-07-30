import api from "@/lib/api";

/**
 * Extracts a filename from a `Content-Disposition` response header, falling
 * back to a caller-supplied default when the header is missing or doesn't
 * carry a filename.
 */
export function extractFilenameFromContentDisposition(
  contentDisposition: string | undefined,
  fallback: string,
): string {
  if (!contentDisposition) return fallback;
  const match = /filename="?([^";]+)"?/i.exec(contentDisposition);
  return match?.[1] || fallback;
}

/**
 * Downloads a contract's generated PDF/DOCX via the authenticated
 * `GET /contract/:id/download` endpoint (the file no longer lives at a
 * public static path) and triggers a browser save via a temporary
 * object-URL `<a>` click.
 */
export async function downloadContractFile(
  id: number,
  fallbackFilename?: string,
): Promise<void> {
  const res = await api.get(`/contract/${id}/download`, {
    responseType: "blob",
  });
  const blob = res.data as Blob;
  const filename = extractFilenameFromContentDisposition(
    res.headers?.["content-disposition"],
    fallbackFilename || `contract-${id}.pdf`,
  );

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
