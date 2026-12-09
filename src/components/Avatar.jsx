import { useState } from 'react';
import { getInitials } from '../utils/time';

export default function Avatar({ username, avatarUrl, size = 32 }) {
  const [imgError, setImgError] = useState(false);

  if (avatarUrl && !imgError) {
    return (
      <img
        src={avatarUrl}
        alt={username || 'User'}
        className="avatar-img"
        style={{ width: size, height: size }}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <span
      className="avatar-fallback"
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.38)) }}
    >
      {getInitials(username)}
    </span>
  );
}
