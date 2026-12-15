require("dotenv").config({ quiet: true });

const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// routes/admin.js imports these two helpers, but they were never defined,
// so adding/editing an intern with a profile photo always failed.

// Upload an in-memory image buffer (multer memoryStorage) to Cloudinary.
const uploadProfilePhoto = (buffer) =>
  new Promise((resolve, reject) => {
    if (!buffer) {
      reject(new Error("Profile photo file data is missing."));
      return;
    }

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "A2-Technologies/Profile-Photos",
        resource_type: "image",
      },
      (error, result) => (error ? reject(error) : resolve(result)),
    );

    stream.end(buffer);
  });

const deleteCloudinaryImage = (publicId) =>
  cloudinary.uploader.destroy(publicId, { resource_type: "image" });

// Default export stays the configured cloudinary instance (routes/task.js uses
// cloudinary.uploader directly); helpers are attached for routes/admin.js.
module.exports = cloudinary;
module.exports.uploadProfilePhoto = uploadProfilePhoto;
module.exports.deleteCloudinaryImage = deleteCloudinaryImage;
