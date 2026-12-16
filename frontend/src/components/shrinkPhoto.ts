// Vercel refuses requests above 4.5 MB, so a bigger photo is made smaller in the
// browser first. A profile picture never needs more than 1200 pixels.
const MAX_REQUEST_PHOTO = 4 * 1024 * 1024;
const MAX_SIDE = 1200;

export const shrinkPhoto = async (file: File): Promise<File> => {
  if (file.size <= MAX_REQUEST_PHOTO) return file;

  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to prepare the photo.");
  context.fillStyle = "#fff"; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.9),
  );
  if (!blob) throw new Error("Unable to prepare the photo.");

  return new File([blob], "profile-photo.jpg", { type: "image/jpeg" });
};
