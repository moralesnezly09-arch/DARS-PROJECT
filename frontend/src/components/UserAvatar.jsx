import { useEffect, useState } from "react";
import { getAssetUrl } from "../api/axios";

function UserAvatar({ name, profilePicture, size = 36, className = "topbar-avatar" }) {
  const [failed, setFailed] = useState(false);
  const src = getAssetUrl(profilePicture);
  const initial = (name || "U").trim().charAt(0).toUpperCase() || "U";

  useEffect(() => {
    setFailed(false);
  }, [profilePicture]);

  return (
    <span
      className={className}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(12, Math.round(size * 0.42)),
      }}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name || "User photo"}
          onError={() => setFailed(true)}
        />
      ) : (
        initial
      )}
    </span>
  );
}

export default UserAvatar;
