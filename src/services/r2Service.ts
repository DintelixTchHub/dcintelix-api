import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { config } from "../config/env";

const configuredEndpoint = config.r2.endpoint.replace(new RegExp(`/${config.r2.bucket}$`), "");

const r2Client = new S3Client({
  region: "auto",
  endpoint: configuredEndpoint || `https://${config.r2.accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: config.r2.accessKeyId,
    secretAccessKey: config.r2.secretAccessKey,
  },
});

export const uploadPrivateBuffer = async (
  body: Buffer,
  key: string,
  contentType: string,
): Promise<void> => {
  await r2Client.send(new PutObjectCommand({
    Bucket: config.r2.bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
    ContentLength: body.length,
  }));
};

export const uploadPrivateFile = async (
  file: { buffer: Buffer; mimetype: string },
  key: string,
): Promise<void> =>
  uploadPrivateBuffer(file.buffer, key, file.mimetype);

export const getPrivateFileUrl = async (key: string, expiresIn = 900): Promise<string> => {
  return getSignedUrl(r2Client, new GetObjectCommand({ Bucket: config.r2.bucket, Key: key }), { expiresIn });
};

export const getProjectImageUrl = async (key: string): Promise<string> => {
  const publicUrl = config.r2.publicUrl.trim().replace(/\/+$/, "");
  if (publicUrl) {
    const encodedKey = key.split("/").map(encodeURIComponent).join("/");
    return `${publicUrl}/${encodedKey}`;
  }
  return getPrivateFileUrl(key, 7 * 24 * 60 * 60);
};

export const deletePrivateFile = async (key: string): Promise<void> => {
  await r2Client.send(new DeleteObjectCommand({ Bucket: config.r2.bucket, Key: key }));
};