/* ============================================================
   COACH KELLY G FUNNEL SETTINGS
   This is the only file that needs editing to take the funnel live.
   Empty values = "preview mode": every page still works end to end,
   leads are kept in the browser only, and buttons move to the next step.
   ============================================================ */
window.KG_CONFIG = {

  // Where every opt-in, application, order and booking is sent (JSON POST).
  // Works with Zapier / Make / n8n "catch hook" URLs, or any CRM webhook.
  leadWebhook: "",

  // Booking calendar shown on book.html (Calendly, Cal.com, Google booking page, etc.).
  // Leave empty to show the built-in preview calendar.
  calendarUrl: "https://stan.store/CoachKellyG/p/crown-check-call",   // her free 30-minute Crown Check Call on Stan (opens in a new tab: Stan pages can't be embedded)

  // Kelly's videos (YouTube, Vimeo or Loom EMBED links). Empty = branded "video coming" frame.
  video: {
    vsl: "../assets/video/training-10-second-reset.mp4",   // her own training video (Dec 16 recording, edited)
    welcome: "",    // short hello on /reset/welcome.html
    upsell: "",     // 60-second Power Hour pitch on /shop/upgrade.html
    booked: "assets/video/crown-check-hello.mp4",   // Crown Check hello on /booked.html (cut from her own recording, Dec 15)
    workshop: "../assets/video/hello-new-her-invite.mp4"   // Kelly's Hello New Her invitation on /workshop/ (edited Dec 15)
  },

  // Where the free downloads live (PDF links). Defaults point at her current Stan Store pages.
  downloads: {
    reset: "https://stan.store/CoachKellyG/p/pause-before-you-pop-off-the-10second-reset-",
    journal: "assets/downloads/a-powerful-pause-journal.pdf"   // her 32-page "A Powerful Pause" journal, hosted here for an instant free download
  },

  // Best option for the cart: a small checkout endpoint that creates a Stripe Checkout session
  // for whatever is in the cart (main product + any order bumps) and returns {url}.
  // When set, checkout.html POSTs {items:[keys], customer:{...}, next} here and redirects to the url.
  checkoutEndpoint: "",

  // Fallback: single Stripe Payment Links per product (used for one-click upsells/downsells,
  // and at checkout when no endpoint is set). Empty = preview mode.
  // Today these products sell on her Stan Store; swap in Stripe links when ready.
  pay: {
    toolkit: "https://stan.store/CoachKellyG/p/menopause-reset-toolkit",            // Menopause Reset Toolkit $17 (Stan)
    toolkit_cortisol: "",   // Toolkit + Cortisol mini guide (order bump) $24
    cortisol: "https://stan.store/CoachKellyG/p/sis-its-your-cortisol",           // Sis, It's Your Cortisol $7 (Stan)
    powerhour: "https://stan.store/CoachKellyG/p/the-power-hour-discounted-for-toolkit-owners",          // Toolkit owner Power Hour $47 (Stan, pay + pick a time) (bump at checkout = $64 with the toolkit, or one-click after)
    powerhour_solo: "https://stan.store/CoachKellyG/p/menopause-power-hour11-support-with-coach-kellyg",     // Power Hour on its own $59 (Stan: pay + pick a time in one step)
    decks: "",              // Deck Duo $12
    circle: "https://stan.store/CoachKellyG/p/the-composed-woman--founding-circle",              // The Composed Woman Founding Circle $297 (Stan)
    toolkit_powerhour: "https://stan.store/CoachKellyG/p/menopause-reset-toolkit--power-hour-"   // Toolkit + Power Hour bundle $64 (Stan)
  },

  // Workshop details for /workshop/
  workshop: {
    title: "Hello New Her: Feel Like Yourself Again",
    dateLabel: "Thursday, January 21, 2027 · 7 PM ET",   // e.g. "Wednesday, January 28 · 7:00 PM ET"
    startISO: "2027-01-21T19:00:00-05:00",                          // e.g. "2027-01-28T19:00:00-05:00" (turns on the countdown + calendar file)
    joinUrl: "https://us06web.zoom.us/j/84850741008?pwd=rG0Amqtt1BcZ5aTT6kFjhGf7efTtU1.1"   // her Zoom webinar link (Zoom asks each guest to register, then emails their personal join link)
  },

  // Separate calendar for paid Power Hour clients (empty = built-in preview calendar)
  powerHourCalendarUrl: "https://stan.store/CoachKellyG/p/menopause-power-hour11-support-with-coach-kellyg",

  // The Composed Woman(TM) Founding Circle (beta, 6 women). Shown only through the post-workshop invitation.
  circle: {
    startLabel: "Begins Thursday, February 18, 2027 · 7 PM ET",          // e.g. "Begins Tuesday, February 9 · 7 PM ET" (empty = "Start date announced soon")
    groupUrl: "https://fb.me/g/7Vb8bc7Gq/HJNdwKt5"   // her private Facebook group "The Composed Woman - Founding Circle" (Dec 18)
  },

  contactEmail: "kellyg@daughterruthbrand.com"
};

/* Product catalog — real names and prices from her Stan Store (Dec 2026).
   "decks" is a suggested bundle of her two $9 decks; confirm the price with Kelly. */
window.KG_PRODUCTS = {
  toolkit:   { name: "The Menopause Reset Toolkit", short: "Reset Toolkit", price: 17, was: null, img: "cover-toolkit.png" },
  cortisol:  { name: "Sis, It's Your Cortisol", short: "Cortisol Mini Guide", price: 7, was: null, img: "cover-cortisol.png",
               bumpTitle: "Yes! Add the Cortisol mini guide for just $7",
               bumpText: "A short guide to cortisol, everyday stress, and habits you can try when life feels like a lot." },
  powerhour: { name: "The Power Hour: 60-Minute Personalized Empowerment Session", short: "Power Hour", price: 47, was: 59, img: "kelly-portrait.jpg",
               bumpRequires: "toolkit", noUpsellSteps: true, note: "Your special Toolkit owner Power Hour implementation session. You'll schedule immediately after purchase.",
               includes: ["60-minute private coaching session", "Personalized Toolkit implementation", "Individualized action plan"],
               bumpTitle: "Add your Power Hour with Kelly for $47 (normally $59)",
               bumpText: "You've invested in the tools. Now let's put them into action. Get the entire Toolkit for just $5 more than the Power Hour alone: $64 together, a $76 value." },
  powerhour_solo: { name: "The Power Hour: 60-Minute Personalized Empowerment Session", short: "Power Hour", price: 59, was: null, img: "kelly-portrait.jpg", grants: "powerhour",
               noUpsellSteps: true, note: "An intentional hour dedicated to working through a specific challenge and developing practical strategies that fit your life. You'll schedule immediately after purchase.",
               includes: ["60-minute private coaching session", "Personalized strategies and guidance", "Individualized action plan"] },
  circle:    { name: "The Composed Woman\u2122 Founding Circle", short: "Founding Circle", price: 297, was: null, img: "kelly-hat.jpg" },
  decks:     { name: "The Deck Duo: Thrive & Conquer + Mindfully F.L.Y.", short: "Deck Duo", price: 12, was: 18, img: "deck-duo.png",
               bumpTitle: "Add the Deck Duo for $12 (normally $18)",
               bumpText: "Both of my card decks: symptom breakdowns for the hard days, plus F.L.Y. (First Love Yourself) affirmations for your mirror, journal or bag." }
};
