import type { MetadataRoute } from "next"
import { site } from "@/lib/site"

const pages: [path: string, priority: number][] = [
  ["", 1],
  ["/fonctionnalites", 0.9],
  ["/tarifs", 0.9],
  ["/faq", 0.7],
  ["/documentation/emcef", 0.7],
  ["/register", 0.7],
  ["/a-propos", 0.5],
  ["/contact", 0.5],
  ["/mentions-legales", 0.2],
  ["/conditions", 0.2],
  ["/confidentialite", 0.2],
  ["/cookies", 0.2],
]

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(([path, priority]) => ({ url: `${site.url}${path}`, priority }))
}
