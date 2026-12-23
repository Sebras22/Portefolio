import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const serverDir = resolve(root, 'dist-server')

const SITE = 'https://sebastienbranly.fr'
const LANGS = ['fr', 'en']

const { render } = await import(pathToFileURL(resolve(serverDir, 'entry-server.js')).href)
const template = readFileSync(resolve(dist, 'index.html'), 'utf8')

const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const alternates = [
  ...LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}/${l}/" />`),
  `<link rel="alternate" hreflang="x-default" href="${SITE}/" />`,
].join('\n    ')

const NAME = 'Sébastien Branly'
const OG_IMAGE = `${SITE}/og-image.png`
const OG_ALT = {
  fr: 'Sébastien Branly, développeur fullstack à Paris',
  en: 'Sébastien Branly, fullstack developer in Paris',
}
const JOB_TITLE = { fr: 'Développeur Fullstack', en: 'Fullstack Developer' }
// Mêmes liens que dans src/content/profile.ts
const SAME_AS = ['https://github.com/Sebras22', 'https://www.linkedin.com/in/sebastien-branly-dev/']

function seoTags(lang, meta) {
  const url = `${SITE}/${lang}/`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${SITE}/#person`,
        name: NAME,
        url: `${SITE}/`,
        image: OG_IMAGE,
        jobTitle: JOB_TITLE[lang],
        description: meta.description,
        address: { '@type': 'PostalAddress', addressLocality: 'Paris', addressCountry: 'FR' },
        knowsLanguage: ['fr', 'en'],
        knowsAbout: ['React', 'TypeScript', 'Spring Boot', 'Node.js', 'GraphQL', 'UI / UX'],
        sameAs: SAME_AS,
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE}/#website`,
        url: `${SITE}/`,
        name: `${NAME} · ${JOB_TITLE[lang]}`,
        inLanguage: lang,
        publisher: { '@id': `${SITE}/#person` },
      },
    ],
  }
  return [
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    `<meta name="author" content="${NAME}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${NAME}" />`,
    `<meta property="og:title" content="${escape(meta.title)}" />`,
    `<meta property="og:description" content="${escape(meta.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escape(OG_ALT[lang])}" />`,
    ...LANGS.filter((l) => l !== lang).map(
      (l) => `<meta property="og:locale:alternate" content="${l === 'fr' ? 'fr_FR' : 'en_GB'}" />`,
    ),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escape(meta.title)}" />`,
    `<meta name="twitter:description" content="${escape(meta.description)}" />`,
    `<meta name="twitter:image" content="${OG_IMAGE}" />`,
    `<meta name="twitter:image:alt" content="${escape(OG_ALT[lang])}" />`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ')
}

function page(lang) {
  const { html, meta } = render(lang)
  return template
    .replace(/<html lang="[^"]*"/, `<html lang="${lang}"`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(meta.title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${escape(meta.description)}" />`,
    )
    .replace(
      '</head>',
      `  <link rel="canonical" href="${SITE}/${lang}/" />\n    ${alternates}\n    <meta property="og:locale" content="${lang === 'fr' ? 'fr_FR' : 'en_GB'}" />\n    ${seoTags(lang, meta)}\n  </head>`,
    )
    .replace('<div id="root"></div>', `<div id="root">${html}</div>`)
}

for (const lang of LANGS) {
  mkdirSync(resolve(dist, lang), { recursive: true })
  writeFileSync(resolve(dist, lang, 'index.html'), page(lang))
  console.log(`prerendered /${lang}/`)
}

const lastmod = new Date().toISOString().slice(0, 10)
const alternateLinks = (indent) =>
  [
    ...LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}/${l}/"/>`),
    `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>`,
  ].join(`\n${indent}`)
writeFileSync(
  resolve(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map(
  (l) => `  <url>
    <loc>${SITE}/${l}/</loc>
    <lastmod>${lastmod}</lastmod>
    ${alternateLinks('    ')}
  </url>`,
).join('\n')}
</urlset>
`,
)
console.log('wrote sitemap.xml')

const fr = render('fr').meta
writeFileSync(
  resolve(dist, 'index.html'),
  `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escape(fr.title)}</title>
    <meta name="description" content="${escape(fr.description)}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="canonical" href="${SITE}/" />
    ${alternates}
    <script>
      var l = (navigator.languages && navigator.languages[0]) || navigator.language || 'fr'
      location.replace((l.toLowerCase().indexOf('en') === 0 ? '/en/' : '/fr/') + location.search + location.hash)
    </script>
  </head>
  <body>
    <noscript>
      <p><a href="/fr/">Français</a> | <a href="/en/">English</a></p>
    </noscript>
  </body>
</html>
`,
)
console.log('wrote / (language redirect)')

rmSync(serverDir, { recursive: true, force: true })
