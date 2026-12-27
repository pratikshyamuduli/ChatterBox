import "./config.js"; // loads CLOUDINARY_URL before Cloudinary looks for it
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { HttpError } from "./errors.js";

const MAX_BYTES = 5 * 1024 * 1024;
const NOT_AN_IMAGE = "Only JPG, PNG, WebP and GIF images are allowed";

// Memory storage: the file is never written to the server's disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1, fields: 5, fieldSize: 20 * 1024 },
  fileFilter: (req, file, done) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype);
    done(allowed ? null : new HttpError(400, NOT_AN_IMAGE), allowed);
  },
}).single("image");

// The browser only claims a file type, so also look at the first bytes of the real file.
function looksLikeImage(buffer) {
  const start = buffer.toString("latin1", 0, 12);
  return (
    start.startsWith("\xFF\xD8\xFF") || // JPG
    start.startsWith("\x89PNG\r\n\x1A\n") ||
    /^GIF8[79]a/.test(start) ||
    /^RIFF[\s\S]{4}WEBP/.test(start)
  );
}

export function readImage(req, res, next) {
  upload(req, res, (err) => {
    if (err instanceof HttpError) return next(err);
    if (err?.code === "LIMIT_FILE_SIZE") return next(new HttpError(413, "Images can be up to 5 MB"));
    if (err) return next(new HttpError(400, "The upload could not be read"));
    if (req.file && !looksLikeImage(req.file.buffer)) return next(new HttpError(400, NOT_AN_IMAGE));
    next();
  });
}

// Shrinks huge photos. Re-encoding also drops hidden data such as GPS location.
const POST_SIZE = { width: 1600, height: 1600, crop: "limit" };
export const AVATAR_SIZE = { width: 640, height: 640, crop: "fill" }; // always square

export function uploadImage(buffer, transformation = POST_SIZE) {
  return new Promise((resolve, reject) => {
    const options = {
      folder: "chatterbox",
      resource_type: "image",
      timeout: 60_000,
      transformation,
    };
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (!err) return resolve({ url: result.secure_url, publicId: result.public_id });
      if (err.http_code === 400) return reject(new HttpError(400, "That image could not be read"));
      console.error("Cloudinary upload failed:", err.http_code || err.name);
      reject(new HttpError(502, "The image could not be uploaded. Please try again."));
    });
    stream.end(buffer);
  });
}

// Never throws: a failed clean-up must not hide the error that caused it.
export async function deleteImage(publicId) {
  try {
    await cloudinary.uploader.destroy(publicId, { invalidate: true }); // also clear cached copies
  } catch (err) {
    console.error("Cloudinary clean-up failed:", err.http_code || err.name);
  }
}

// ".../upload/v123/chatterbox/abc.png" -> "chatterbox/abc"
export async function deleteImageByUrl(url) {
  const publicId = url?.match(/\/(chatterbox\/[^./]+)\.\w+$/)?.[1];
  if (publicId) await deleteImage(publicId);
}
