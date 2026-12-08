/* ============================================================
   Sidra — portfolio settings
   ------------------------------------------------------------------
   Everything editable lives in this one object.

   The videos and shorts below were read from her public channel
   (https://youtube.com/@sidraelsabryworld) on 9 Dec 2026, newest first.
   Titles, dates and ids are hers: do not retype them by hand, re-run
   the export if you need a refresh.

   Leave facebookPage as "" and the Facebook section shows a marked
   placeholder instead of an empty box.
   ============================================================ */

window.SIDRA_CONFIG = {
  /* Her YouTube channel */
  youtubeChannel: "https://youtube.com/@sidraelsabryworld",

  /* Her Facebook page (resolved from the share link he sent) */
  facebookPage: "https://www.facebook.com/SidraElsabryWorld",

  /* Optional contact email. Leave "" to keep any email off the page. */
  contactEmail: "",

  /* The YouTube videos and shorts are not listed here.
     They live in assets/videos-data.js, which the daily GitHub Action
     (scripts/update-videos.mjs) keeps in step with her channel.
     To refresh them by hand: node scripts/update-videos.mjs */

  /* Facebook videos from her page, newest first.
     Facebook has no public embed like YouTube, so each card opens on Facebook.
     url = the video's own address, thumb = a copy of its cover image. */
  facebookVideos: [
    { id: "1484226097011868", title: "🐾💻 Sidra’s Animal Sounds App! 🦁🐘🐱🐶", date: "2026-12-06", url: "https://www.facebook.com/SidraElsabryWorld/videos/-sidras-animal-sounds-app-sidra-created-her-own-animal-app-on-code-org-and-had-f/1484226097011868/", thumb: "assets/fb/1484226097011868.jpg" },
    { id: "2085883128757199", title: "🌬️🔋 Sidra makes a circuit for a fan! ⚡", date: "2026-12-04", url: "https://www.facebook.com/SidraElsabryWorld/videos/%EF%B8%8F-sidra-makes-a-circuit-for-a-fan-using-a-motor-battery-holder-crocodile-wires-s/2085883128757199/", thumb: "assets/fb/2085883128757199.jpg" },
    { id: "4407975182818685", title: "Sidra Programmed a Robot to Play Football! 🤯🤖⚽", date: "2026-07-11", url: "https://www.facebook.com/SidraElsabryWorld/videos/sidra-programmed-a-robot-to-play-football-/4407975182818685/", thumb: "assets/fb/4407975182818685.jpg" },
    { id: "965641973185836", title: "Sidra’s Robot Adventure on a New Map! 🤖🗺️", date: "2026-07-01", url: "https://www.facebook.com/SidraElsabryWorld/videos/sidras-robot-adventure-on-a-new-map-%EF%B8%8F/965641973185836/", thumb: "assets/fb/965641973185836.jpg" },
    { id: "1339399887631557", title: "What’s Inside This Robot Box? 😱🤖", date: "2026-06-30", url: "https://www.facebook.com/SidraElsabryWorld/videos/whats-inside-this-robot-box-sidras-unboxing-adventure/1339399887631557/", thumb: "assets/fb/1339399887631557.jpg" },
    { id: "824792673902509", title: "You Won’t Believe What Sidra Made the Robot Do! 😱🤖", date: "2026-06-14", url: "https://www.facebook.com/SidraElsabryWorld/videos/you-wont-believe-what-sidra-made-the-robot-do-/824792673902509/", thumb: "assets/fb/824792673902509.jpg" },
    { id: "27768964602709713", title: "Sidra Couldn't Stop Smiling After Seeing These Musical Instruments! 😲🎶 🎵", date: "2026-06-11", url: "https://www.facebook.com/SidraElsabryWorld/videos/sidra-couldnt-stop-smiling-after-seeing-these-musical-instruments-/27768964602709713/", thumb: "assets/fb/27768964602709713.jpg" },
    { id: "1535819884656461", title: "You Won’t Believe Where Sidra’s New Adventure Takes Her! 😲✨", date: "2026-06-10", url: "https://www.facebook.com/SidraElsabryWorld/videos/you-wont-believe-where-sidras-new-adventure-takes-her-/1535819884656461/", thumb: "assets/fb/1535819884656461.jpg" },
    { id: "2703057546754584", title: "Watch Sidra Turn Her Dolls into Princess Brides! 👑💖", date: "2026-06-02", url: "https://www.facebook.com/SidraElsabryWorld/videos/watch-sidra-turn-her-dolls-into-princess-brides-/2703057546754584/", thumb: "assets/fb/2703057546754584.jpg" },
    { id: "2264988777587230", title: "What Sidra Found at the Library Shocked Everyone! 😲📚", date: "2026-06-01", url: "https://www.facebook.com/SidraElsabryWorld/videos/what-sidra-found-at-the-library-shocked-everyone-/2264988777587230/", thumb: "assets/fb/2264988777587230.jpg" }
  ]
};
