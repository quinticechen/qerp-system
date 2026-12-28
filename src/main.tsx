import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { applyLocale } from './i18n'
import { initialLocale } from './i18n/deviceLocale'

// The HTML file carries the public page's meta tags (vite-plugin-public-pages.ts) for crawlers that don't run JavaScript.
// Drop them so each page's SEO component (react-helmet-async) is the only source.
document.head.querySelectorAll('[data-default-seo]').forEach((element) => element.remove());

// Load the language first so the page never flashes in another one; zh-TW is bundled if that fails
applyLocale(initialLocale())
  .catch((error: unknown) => console.error('Error loading language:', error))
  .finally(() => createRoot(document.getElementById("root")!).render(<App />));
