const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { uploadsDir, medicinesDir, prescriptionsDir } = require('../config/uploads');

// Resolve upload type from the route as well as multipart fields.
// Multer parses multipart data itself, so req.body values set before multer
// can be cleared during parsing.
const getUploadType = (req) => {
  if (req.body && req.body.type) return req.body.type;
  if (req.originalUrl && req.originalUrl.includes('/admin/medicines')) return 'medicine';
  if (req.originalUrl && req.originalUrl.includes('/prescriptions')) return 'prescription';
  if (req.originalUrl && (req.originalUrl.includes('/admin/payment-settings') || req.originalUrl.includes('/admin/settings'))) return 'paymentqr';
  return undefined;
};

// Configure storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    let uploadPath;

    if (getUploadType(req) === 'medicine') {
      uploadPath = medicinesDir;
    } else if (getUploadType(req) === 'prescription') {
      uploadPath = prescriptionsDir;
    } else if (getUploadType(req) === 'paymentqr') {
      uploadPath = uploadsDir;
    } else {
      uploadPath = medicinesDir;
    }

    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    const filename = path.basename(file.originalname, extension);
    cb(null, `${filename}-${uniqueSuffix}${extension}`);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  // Check file type
  const allowedTypes = {
    image: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
    document: ['application/pdf', 'image/jpeg', 'image/png']
  };

  if (getUploadType(req) === 'medicine') {
    // Medicine images
    if (allowedTypes.image.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, GIF, and WebP images are allowed for medicine images'), false);
    }
  } else if (getUploadType(req) === 'paymentqr') {
    if (allowedTypes.image.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Payment QR must be a JPEG, PNG, GIF or WebP image'), false);
  } else if (getUploadType(req) === 'prescription') {
    // Prescription documents
    if (allowedTypes.document.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPEG, and PNG files are allowed for prescriptions'), false);
    }
  } else {
    cb(new Error('Invalid upload type'), false);
  }
};

// Configure upload limits
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB default
    files: 10 // Maximum 10 files
  }
});

// Error handling for multer
exports.handleUploadErrors = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    // Multer errors
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size exceeds the maximum limit of 5MB'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files uploaded'
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message
    });
  } else if (err) {
    // Other errors
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  next();
};

// Single file upload
exports.uploadSingle = upload.single('file');

// Multiple files upload
exports.uploadMultiple = upload.array('files', 10);

// Get file URL
exports.getFileUrl = (filename) => {
  return `/uploads/${filename}`;
};

// Delete file
exports.deleteFile = (filename) => {
  const filePath = path.join(uploadsDir, filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    return true;
  }
  return false;
};