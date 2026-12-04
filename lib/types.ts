export interface Station {
  id: string;
  name: string;
  /** Direct HTTPS stream URL the browser can play. */
  url: string;
  homepage: string;
  favicon: string;
  tags: string[];
  country: string;
  countryCode: string;
  language: string;
  codec: string;
  bitrate: number;
  /** True when the stream is HLS (.m3u8) and needs hls.js outside Safari. */
  hls: boolean;
  votes: number;
}

export interface Country {
  code: string;
  name: string;
  count: number;
}

export interface StationsResponse {
  stations: Station[];
  /** How many rows the directory returned before filtering, used for paging. */
  rawCount: number;
}
