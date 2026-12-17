export type VideoProvider =
  | 'youtube'
  | 'vimeo'
  | 'bunny'
  | 'gdrive'
  | 'loom'
  | 'mp4'
  | 'iframe'
  | 'invalid';

export interface ParsedVideoEmbed {
  provider: VideoProvider;
  embedUrl: string;
  providerLabel: string;
}

/**
 * Modular Bunny.net embed resolver.
 * Replace or extend this helper when adding Bunny.net SHA-256 signed token URLs:
 * e.g., append `?token=${signedToken}&expires=${expires}` to the returned URL.
 */
function resolveBunnyEmbedUrl(parsed: URL): string {
  if (parsed.hostname.includes('video.bunnycdn.com')) {
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length >= 3 && parts[0] === 'play') {
      return `https://iframe.mediadelivery.net/embed/${parts[1]}/${parts[2]}?autoplay=false&preload=true`;
    }
  }
  return parsed.toString();
}

export function resolveVideoEmbed(rawUrl: string): ParsedVideoEmbed {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { provider: 'invalid', embedUrl: '', providerLabel: 'Unavailable' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { provider: 'invalid', embedUrl: '', providerLabel: 'Invalid URL' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { provider: 'invalid', embedUrl: '', providerLabel: 'Blocked Protocol' };
  }

  const host = parsed.hostname.toLowerCase();

  // YouTube (standard, shortened, or unlisted watch/embed links)
  if (host.includes('youtube.com') || host.includes('youtu.be') || host.includes('youtube-nocookie.com')) {
    let videoId = '';
    if (host.includes('youtu.be')) {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
    } else if (parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.split('/')[2] || '';
    } else if (parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.split('/')[2] || '';
    } else {
      videoId = parsed.searchParams.get('v') || '';
    }

    if (videoId) {
      return {
        provider: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1`,
        providerLabel: 'YouTube',
      };
    }
  }

  // Vimeo
  if (host.includes('vimeo.com')) {
    const segments = parsed.pathname.split('/').filter(Boolean);
    const numericId = segments.find((seg) => /^\d+$/.test(seg));
    if (numericId) {
      const hashParam = parsed.searchParams.get('h');
      const query = hashParam ? `?h=${encodeURIComponent(hashParam)}&dnt=1` : '?dnt=1';
      return {
        provider: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${numericId}${query}`,
        providerLabel: 'Vimeo',
      };
    }
  }

  // Google Drive external video link -> preview embed
  if (host.includes('drive.google.com')) {
    const match = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    const fileId = match?.[1] || parsed.searchParams.get('id');
    if (fileId) {
      return {
        provider: 'gdrive',
        embedUrl: `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`,
        providerLabel: 'Google Drive',
      };
    }
  }

  // Loom share -> embed
  if (host.includes('loom.com')) {
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length >= 2 && (parts[0] === 'share' || parts[0] === 'embed')) {
      return {
        provider: 'loom',
        embedUrl: `https://www.loom.com/embed/${encodeURIComponent(parts[1])}`,
        providerLabel: 'Loom Video',
      };
    }
  }

  // Bunny.net Stream
  if (host.includes('mediadelivery.net') || host.includes('bunnycdn.com') || host.includes('b-cdn.net')) {
    if (/\.(mp4|webm|m3u8)(\?.*)?$/i.test(parsed.pathname)) {
      return {
        provider: 'mp4',
        embedUrl: parsed.toString(),
        providerLabel: 'Bunny Stream',
      };
    }
    return {
      provider: 'bunny',
      embedUrl: resolveBunnyEmbedUrl(parsed),
      providerLabel: 'Bunny.net Stream',
    };
  }

  // Direct MP4 / WebM video file
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
    return {
      provider: 'mp4',
      embedUrl: parsed.toString(),
      providerLabel: 'Direct Video',
    };
  }

  // Generic HTTPS iframe embed
  return {
    provider: 'iframe',
    embedUrl: parsed.toString(),
    providerLabel: 'External Video',
  };
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  if (!rawUrl || !rawUrl.trim()) return false;
  try {
    const u = new URL(rawUrl.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}
