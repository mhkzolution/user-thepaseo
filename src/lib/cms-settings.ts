export type CmsSettingHtml = {
  id: string
  description: string
}

const apiBase = () =>
  (process.env.NEXT_PUBLIC_API_URL || "https://admin.thepaseo.co.th/api").replace(
    /\/$/,
    ""
  )

async function fetchCmsSetting(path: string): Promise<CmsSettingHtml | null> {
  const res = await fetch(`${apiBase()}/${path}`, {
    credentials: "include",
  })
  if (!res.ok) {
    throw new Error(`Failed to load CMS setting: ${path} (${res.status})`)
  }
  return res.json()
}

/** Existing Admin CMS endpoint — do not rename or invent content. */
export function fetchTermsOfService(): Promise<CmsSettingHtml | null> {
  return fetchCmsSetting("admin/settings/termsofservice")
}

/** Existing Admin CMS endpoint — do not rename or invent content. */
export function fetchBusinessInformation(): Promise<CmsSettingHtml | null> {
  return fetchCmsSetting("admin/settings/businessinformation")
}
