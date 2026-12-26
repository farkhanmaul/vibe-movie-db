export interface TmdbMediaItem {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  media_type?: 'movie' | 'tv' | 'person';
  genre_ids?: number[];
  popularity?: number;
}

export interface TmdbGenre {
  id: number;
  name: string;
}

const TMDB_BASE = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';

export function posterUrl(path?: string | null, size: 'w342' | 'w500' = 'w342'): string {
  return path ? `${IMAGE_BASE}/${size}${path}` : '/placeholder-poster.svg';
}

export function backdropUrl(path?: string | null, size: 'w780' | 'w1280' = 'w1280'): string {
  return path ? `${IMAGE_BASE}/${size}${path}` : '/placeholder-backdrop.svg';
}

export function mediaTitle(item: TmdbMediaItem): string {
  return item.title || item.name || item.original_title || item.original_name || 'Untitled';
}

export function mediaYear(item: TmdbMediaItem): string {
  const date = item.release_date || item.first_air_date || '';
  return date ? date.slice(0, 4) : 'TBA';
}

export function mediaHref(item: TmdbMediaItem, fallbackType: 'movie' | 'tv' = 'movie'): string {
  const type = item.media_type === 'tv' || item.media_type === 'movie' ? item.media_type : fallbackType;
  return `/${type}/${item.id}`;
}

export async function fetchTmdbBuild<T>(endpoint: string, params: Record<string, string | number> = {}): Promise<T | null> {
  const token = process.env.TMDB_READ_TOKEN;
  if (!token) return null;

  const url = new URL(`${TMDB_BASE}${endpoint}`);
  url.searchParams.set('language', 'en-US');
  url.searchParams.set('include_adult', 'false');
  for (const [k, v] of Object.entries(params)) {
    if (v !== '' && v !== undefined && v !== null) {
      url.searchParams.set(k, String(v));
    }
  }

  try {
    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
