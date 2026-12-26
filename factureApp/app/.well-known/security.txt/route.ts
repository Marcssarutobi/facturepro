import { site } from "@/lib/site"

export const dynamic = "force-static"

export function GET() {
  // « Expires » est obligatoire (RFC 9116) : un an après la construction du site
  const expires = new Date()
  expires.setFullYear(expires.getFullYear() + 1)

  return new Response(
    `Contact: mailto:${site.contactEmail}\nExpires: ${expires.toISOString()}\nPreferred-Languages: fr\nCanonical: ${site.url}/.well-known/security.txt\n`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  )
}
