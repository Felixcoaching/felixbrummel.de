// Läuft nach dem Build (siehe package.json): schreibt für jede Seite eine eigene HTML-Datei
// mit echtem Text, eigenem Titel, eigener Beschreibung und strukturierten Daten.
// Besucher sehen weiterhin die normale React-Seite; Suchmaschinen und KI-Crawler lesen den Text sofort.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC = path.join(ROOT, "dist", "public");
const SITE = "https://felixbrummel.de";
const IMAGE = `${SITE}/images/felix-brummel.jpg`;

const { render } = await import(pathToFileURL(path.join(ROOT, "dist", "server", "entry-server.js")).href);

const person = {
  "@type": "Person",
  "@id": `${SITE}/#felix`,
  name: "Felix Brummel",
  url: `${SITE}/`,
  image: IMAGE,
  jobTitle: "Breathwork Facilitator und Self-Leadership Coach",
  address: { "@type": "PostalAddress", addressLocality: "Münster", addressCountry: "DE" },
  sameAs: ["https://instagram.com/felixbrummel"],
};
const business = {
  "@type": "ProfessionalService",
  "@id": `${SITE}/#business`,
  name: "Felix Brummel Breathwork & Self-Leadership Coaching",
  url: `${SITE}/`,
  image: IMAGE,
  founder: { "@id": `${SITE}/#felix` },
  address: { "@type": "PostalAddress", addressLocality: "Münster", addressCountry: "DE" },
  sameAs: ["https://instagram.com/felixbrummel"],
};
const website = { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: "Felix Brummel", inLanguage: "de-DE" };

const ROUTES = [
  {
    path: "/",
    title: "Self-Leadership Coaching und Breathwork | Felix Brummel",
    description:
      "Self-Leadership Coaching mit Breathwork und somatischer Arbeit. Für alle, die funktionieren und sich wieder spüren wollen. Münster und online.",
    jsonld: { "@context": "https://schema.org", "@graph": [website, person, business] },
  },
  {
    path: "/breathwork-1zu1",
    title: "1:1 Breathwork Session in Münster oder online | Felix Brummel",
    description:
      "1:1 Breathwork Journey mit Felix Brummel in Münster oder online: 90 Minuten inklusive Nachbesprechung, 180 €. Vorab kostenloses Kennenlerngespräch.",
    jsonld: {
      "@context": "https://schema.org",
      "@graph": [
        person,
        {
          "@type": "Service",
          "@id": `${SITE}/breathwork-1zu1/#service`,
          name: "1:1 Breathwork Session",
          description: "Geführte 1:1 Breathwork Journey, 90 Minuten, inklusive Nachbesprechung. Vor Ort in Münster oder online.",
          areaServed: { "@type": "City", name: "Münster" },
          url: `${SITE}/breathwork-1zu1/`,
          provider: { "@id": `${SITE}/#felix` },
          offers: { "@type": "Offer", price: "180", priceCurrency: "EUR", url: `${SITE}/breathwork-1zu1/` },
        },
      ],
    },
  },
  {
    path: "/impressum",
    title: "Impressum | Felix Brummel",
    description: "Impressum und Kontaktdaten von Felix Brummel, Breathwork und Self-Leadership Coaching.",
  },
  {
    path: "/datenschutz",
    title: "Datenschutzerklärung | Felix Brummel",
    description: "Datenschutzerklärung von felixbrummel.de.",
  },
  {
    path: "/fuerdich",
    title: "Drei Atemübungen für stressige Arbeitstage | Felix Brummel",
    description: "Kostenloses PDF mit drei Atemübungen für stressige Arbeitstage.",
    noindex: true,
  },
  {
    path: "/linktree",
    title: "Links | Felix Brummel",
    description: "Alle Links von Felix Brummel auf einen Blick.",
    noindex: true,
  },
];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const template = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf-8");

function build(route) {
  // Netlify liefert Unterseiten mit Schrägstrich am Ende aus, daher steht er auch im Canonical
  const url = route.path === "/" ? `${SITE}/` : `${SITE}${route.path}/`;
  const head = [
    `<link rel="canonical" href="${url}" />`,
    route.noindex ? `<meta name="robots" content="noindex, nofollow" />` : "",
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="de_DE" />`,
    `<meta property="og:site_name" content="Felix Brummel" />`,
    `<meta property="og:title" content="${esc(route.title)}" />`,
    `<meta property="og:description" content="${esc(route.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${IMAGE}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    route.jsonld ? `<script type="application/ld+json">${JSON.stringify(route.jsonld).replace(/</g, "\\u003c")}</script>` : "",
  ]
    .filter(Boolean)
    .join("\n    ");

  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(route.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(route.description)}" />`)
    .replace("</head>", `    ${head}\n  </head>`);

  const body = render(route.path);
  if (!html.includes('<div id="root"></div>')) throw new Error("#root nicht gefunden in index.html");
  html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  return html;
}

for (const route of ROUTES) {
  const html = build(route);
  const file = route.path === "/" ? path.join(PUBLIC, "index.html") : path.join(PUBLIC, route.path, "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html, "utf-8");
  console.log(`prerender ${route.path} -> ${path.relative(ROOT, file)} (${Math.round(html.length / 1024)} KB)`);
}
