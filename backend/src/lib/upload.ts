import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import multer from "multer";

// Local disk storage stands in for an S3-compatible bucket in this MVP — swap the
// storage engine for a real object store before production (see README).
const UPLOAD_DIR = path.join(process.cwd(), "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).slice(0, 10);
    cb(null, `${randomUUID()}${ext}`);
  },
});

// Tags fileFilter rejections so the global error handler can tell "user picked the
// wrong file type" (400) apart from an actual server bug (500) — a bare Error would
// be indistinguishable from any other thrown error by the time it reaches app.ts.
export class UploadRejectedError extends Error {}

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "application/pdf"]);

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new UploadRejectedError("Only JPEG, PNG, or PDF files are accepted"));
      return;
    }
    cb(null, true);
  },
});

// A ~30-second clip on a low-end phone camera is small, but leave headroom — 30MB
// covers a short clip even at a fairly high bitrate without inviting large uploads
// over the 3G connections this app targets.
const ALLOWED_VIDEO_MIME_TYPES = new Set(["video/mp4", "video/quicktime", "video/webm", "video/3gpp"]);

export const uploadVideo = multer({
  storage,
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_VIDEO_MIME_TYPES.has(file.mimetype)) {
      cb(new UploadRejectedError("Only MP4, MOV, WebM, or 3GP video files are accepted"));
      return;
    }
    cb(null, true);
  },
});
