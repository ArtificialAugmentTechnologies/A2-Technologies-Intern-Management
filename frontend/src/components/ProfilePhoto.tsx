import { useState } from "react";
import type { ReactNode } from "react";

type ProfilePhotoProps = {
  src?: string | null;
  alt: string;
  className?: string;
  fallback: ReactNode;
};

// Shows the fallback (initials) when there is no photo or it cannot be loaded.
const ProfilePhoto = ({ src, alt, className, fallback }: ProfilePhotoProps) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || src === failedSrc) return <>{fallback}</>;

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
};

export default ProfilePhoto;
