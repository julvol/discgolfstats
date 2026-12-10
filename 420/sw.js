// Service worker of discgolfstats420: the one of discgolfstats (../sw.js), with
// its own cache, the shared files from the main site one folder up (../) and the funky files of this site.
// (It has to be in this folder: a service worker only controls the pages in its own folder.)

self.DISCGOLFSTATS_SW = {
  cache: "discgolfstats420",
  sharedBase: "../",
  siteFiles: ["css/funky.css", "js/funky.js"],
  cdnFiles: [
    [
      "https://fonts.googleapis.com/css2?family=Bungee&family=Bungee+Shade&family=Fredoka:wght@400;600;700&family=Monoton&display=swap",
      "no-cors",
    ],
  ],
};

importScripts("../sw.js");
