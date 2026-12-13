// One entry per sleeve, in walking order. Duplicate a block to add a song.
// All media paths are relative to music.html. Use local audio or a CORS-enabled URL.
// Set previewStart in seconds (e.g. 62.5), leaving at least 20 seconds of audio.
// Replace the sample recording and artwork, then set demo to false.
// For a release, enter its ISO date (YYYY-MM-DD) and the official https track URLs.
// Paste a song's open.spotify.com or music.apple.com URL into the matching field.
// Each blank field opens a search for the artist and title on that service.
// The accent controls the light in this part of the room.
export const tracks = [
  {
    title: 'Lock the Door', artist: 'Nusayb', releaseDate: null,
    cover: 'music-gallery/door.webp', accent: '#c27aff', demo: true,
    audio: 'music-gallery/door.mp3', previewStart: 0,
    spotify: '', appleMusic: ''
  },
  {
    title: 'Gek op jou', artist: 'Nusayb', releaseDate: null,
    cover: 'music-gallery/gek.webp', accent: '#ff9258', demo: true,
    audio: 'music-gallery/gek.mp3', previewStart: 0,
    spotify: '', appleMusic: ''
  },
  {
    title: 'Let’s Fly', artist: 'Nusayb', releaseDate: null,
    cover: 'music-gallery/fly.webp', accent: '#529fff', demo: true,
    audio: 'music-gallery/fly.mp3', previewStart: 0,
    spotify: '', appleMusic: ''
  }
];
