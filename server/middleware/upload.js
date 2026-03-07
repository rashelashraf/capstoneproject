const multer = require("multer");

// Use memory storage so we get the file as a buffer
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = [
    "text/csv",
    "text/plain",
    "application/vnd.ms-excel",
    "text/tab-separated-values",
    "application/json",
    "application/octet-stream", // some .log files
  ];

  const allowedExts = [".csv", ".txt", ".log", ".json", ".tsv"];
  const ext = file.originalname.toLowerCase().slice(file.originalname.lastIndexOf("."));

  if (allowed.includes(file.mimetype) || allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`File type not supported: ${file.mimetype} (${ext})`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
});

module.exports = upload;
