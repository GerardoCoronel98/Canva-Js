import {
  S3Client,
  ListObjectsV2Command,
  GetObjectCommand,
  PutObjectCommand,
  HeadObjectCommand,
  CopyObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import "dotenv/config";

const s3 = new S3Client({
  endpoint: process.env.B2_ENDPOINT,
  region: "us-east-005",
  credentials: {
    accessKeyId: process.env.B2_KEY_ID,
    secretAccessKey: process.env.B2_APPLICATION_KEY,
  },
});

const BUCKET = process.env.B2_BUCKET_NAME;

export const VALID_FOLDERS = [
  "Videos",
  "Fotos",
  "Flyers",
  "Presentaciones",
  "LabContent/LabAdmin/LabFlyers",
  "LabContent/LabAdmin/LabEventos",
  "LabContent/LabAdmin/LabElementos",
];

export function isValidFolder(folder) {
  return VALID_FOLDERS.includes(folder);
}

export async function listFiles(folder) {
  const allContents = [];
  let continuationToken = undefined;

  do {
    const command = new ListObjectsV2Command({
      Bucket: BUCKET,
      Prefix: `${folder}/`,
      ...(continuationToken ? { ContinuationToken: continuationToken } : {}),
    });
    const response = await s3.send(command);
    allContents.push(...(response.Contents || []));
    continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
  } while (continuationToken);

  return allContents
    .filter((item) => item.Key !== `${folder}/` && !item.Key.endsWith(".bzEmpty"))
    .map((item) => ({
      key: item.Key,
      name: item.Key.replace(`${folder}/`, ""),
      size: item.Size,
      lastModified: item.LastModified,
    }));
}

export async function getFileUrl(key) {
  const command = new GetObjectCommand({ Bucket: BUCKET, Key: key });
  return getSignedUrl(s3, command, { expiresIn: 3600 });
}

export async function uploadFile(fileBuffer, folder, fileName, mimeType, metadata = {}) {
  const key = `${folder}/${fileName}`;
  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: fileBuffer,
    ContentType: mimeType,
    Metadata: metadata,
  });
  await s3.send(command);
  return key;
}

export async function updateFileMetadata(key, newMetadata) {
  const command = new CopyObjectCommand({
    Bucket: BUCKET,
    CopySource: `${BUCKET}/${key}`,
    Key: key,
    Metadata: newMetadata,
    MetadataDirective: "REPLACE",
  });
  await s3.send(command);
}

export async function getFileMetadata(key) {
  const command = new HeadObjectCommand({ Bucket: BUCKET, Key: key });
  const response = await s3.send(command);
  return {
    key,
    size: response.ContentLength,
    contentType: response.ContentType,
    lastModified: response.LastModified,
    metadata: response.Metadata || {},
  };
}
