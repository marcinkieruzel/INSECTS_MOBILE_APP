import { FileSystemUploadType, uploadAsync } from 'expo-file-system/legacy';

export const PREDICT_ENDPOINT = 'https://insects.kpo.noinputsignal.com/predict';

export type Prediction = {
  scientific_name: string;
  taxon_id: number;
  /** Confidence in the 0..1 range. */
  score: number;
};

type PredictSuccess = { predictions: Prediction[] };
type PredictError = { error: string };

export type ImageToClassify = {
  uri: string;
  mimeType?: string | null;
};

/**
 * Uploads an image to the classifier and returns its ranked predictions.
 *
 * Uses expo-file-system's native multipart upload rather than `fetch` + a
 * `{ uri }` FormData part — React Native 0.85's New Architecture networking
 * rejects that legacy part shape ("Unsupported FormDataPart implementation").
 */
export async function classifyInsect(image: ImageToClassify): Promise<Prediction[]> {
  let result;
  try {
    result = await uploadAsync(PREDICT_ENDPOINT, image.uri, {
      httpMethod: 'POST',
      uploadType: FileSystemUploadType.MULTIPART,
      fieldName: 'image',
      mimeType: image.mimeType ?? 'image/jpeg',
    });
  } catch (e) {
    throw new Error(`Could not reach the classifier: ${e instanceof Error ? e.message : String(e)}`);
  }

  let body: PredictSuccess | PredictError;
  try {
    body = JSON.parse(result.body) as PredictSuccess | PredictError;
  } catch {
    throw new Error(`Unexpected response from the server (HTTP ${result.status}).`);
  }

  if (result.status < 200 || result.status >= 300 || 'error' in body) {
    const message = 'error' in body && body.error ? body.error : `Request failed (HTTP ${result.status}).`;
    throw new Error(message);
  }

  return body.predictions ?? [];
}
