import type { Metadata } from 'next';
import { t } from '@/i18n';

/**
 * Open Graph fields for a page. A page's own openGraph replaces the site's, so the site name and the brand
 * image (app/opengraph-image.png) are repeated here.
 */
export function og(title: string, description?: string | null, url?: string): Metadata['openGraph'] {
  return {
    title,
    description: description ?? undefined,
    url,
    siteName: t.common.brand,
    type: 'website',
    locale: 'en_GB',
    images: [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: t.common.brand }],
  };
}
