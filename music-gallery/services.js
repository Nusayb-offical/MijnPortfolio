// Official track links take priority. For a demo, open a real search on the
// platform without guessing a release ID or sending listeners to another artist.
const platforms = [
  { key: 'spotify', name: 'Spotify', host: 'open.spotify.com', search: '/search/' },
  { key: 'appleMusic', name: 'Apple Music', host: 'music.apple.com', search: '/nl/search?term=' }
];

function trackLink(value, host) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && url.host === host && !url.username &&
        !url.password && url.pathname !== '/') return url.href;
  } catch {
    // Invalid or incomplete links use the same search as an empty field.
  }
  return null;
}

export function destinations(track) {
  const title = track.artist + ' – ' + track.title;
  const query = encodeURIComponent((track.artist + ' ' + track.title).trim());
  return platforms.map(({ key, name, host, search }) => {
    const direct = trackLink(track[key], host);
    return {
      key,
      href: direct || 'https://' + host + search + query,
      search: !direct,
      label: direct ? 'Open ' + title + ' on ' + name : 'Search ' + name + ' for ' + title
    };
  });
}
