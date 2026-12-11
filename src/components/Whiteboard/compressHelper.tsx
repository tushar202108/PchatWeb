export const compressCanvas = async (canvasData: unknown) => {
  const json = JSON.stringify(canvasData);

  const compressedStream = new Blob([json])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));

  const buffer = await new Response(compressedStream).arrayBuffer();
  const bytes = new Uint8Array(buffer);

  let binary = "";
  const chunkSize = 0x8000;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(
      ...bytes.subarray(i, i + chunkSize)
    );
  }

  return btoa(binary);
};

export const decompressCanvas = async (canvasData: any) => {
  if (canvasData?.__encoding !== "gzip-base64") {
    return canvasData;
  }

  const binary = atob(canvasData.data);
  const bytes = Uint8Array.from(
    binary,
    (character) => character.charCodeAt(0)
  );

  const decompressedStream = new Blob([bytes.buffer as ArrayBuffer])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));

  const buffer = await new Response(decompressedStream).arrayBuffer();

  return JSON.parse(new TextDecoder().decode(buffer));
};

export interface BoardPage {
  id: string;
  title: string;
  canvas: any | null;
}

export const createPage = (number: number): BoardPage => ({
  id: `page-${Date.now()}-${number}`,
  title: `Page ${number}`,
  canvas: null,
});
export const ensureObjectId = (object: any): string => {
  if (!object.whiteboardObjectId) {
    object.whiteboardObjectId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `object-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  return object.whiteboardObjectId;
};