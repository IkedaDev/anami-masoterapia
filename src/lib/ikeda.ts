import { getCollection, type CollectionEntry } from "astro:content";
import {
  createIkedaClient,
  criteria,
  type Article,
  type IkedaClient,
  type ServiceCatalogItem,
  type SiteSection,
} from "@ikedadev/sdk";
import {
  defaultLandingSections,
  type LandingSectionsData,
} from "../utils/data";
import type { FeatureHotel } from "../domain/models/FeatureHotel";

export interface ServiceCardItem {
  name: string;
  duration: string;
  description: string;
  price: string;
  imageUrl?: string;
}

export interface MergedBlogPost {
  source: "ikeda" | "local";
  slug: string;
  title: string;
  description: string;
  pubDate: Date;
  author: string;
  image: string;
  category?: string;
  contentHtml?: string;
  localEntry?: CollectionEntry<"blog">;
  seo: {
    metaTitle?: string;
    metaDescription?: string;
    ogImageUrl?: string;
    canonicalUrl?: string;
    noindex?: boolean;
  };
}

let clientInstance: IkedaClient | null = null;
let hasLoggedMissingCreds = false;
let mergedBlogCache: Promise<MergedBlogPost[]> | null = null;

function getIkedaEnv(): { baseUrl?: string; apiKey?: string } {
  const baseUrl = (
    import.meta.env.IKEDA_API_URL ??
    (typeof process !== "undefined" ? process.env.IKEDA_API_URL : undefined)
  )?.trim();
  const apiKey = (
    import.meta.env.IKEDA_API_KEY ??
    (typeof process !== "undefined" ? process.env.IKEDA_API_KEY : undefined)
  )?.trim();
  return { baseUrl, apiKey };
}

function getIkedaClient(): IkedaClient | null {
  const { baseUrl, apiKey } = getIkedaEnv();
  if (!baseUrl || !apiKey) {
    if (!hasLoggedMissingCreds) {
      hasLoggedMissingCreds = true;
      console.warn(
        "[ikeda] IKEDA_API_URL o IKEDA_API_KEY no están configuradas; usando fallbacks locales para build/dev."
      );
    }
    return null;
  }

  if (!clientInstance) {
    clientInstance = createIkedaClient({
      routing: {
        mode: "monolith",
        baseUrl,
      },
      auth: {
        type: "apiKey",
        apiKey,
      },
      timeoutMs: 10_000,
    });
  }

  return clientInstance;
}

function pickField(
  source: Record<string, unknown>,
  ...keys: string[]
): unknown {
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null) {
      return source[key];
    }
  }
  return undefined;
}

function asNonEmptyString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : fallback;
}

function asImageUrl(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }
  if (typeof value === "object" && value !== null && "url" in value) {
    const url = (value as { url?: unknown }).url;
    if (typeof url === "string" && url.trim().length > 0) {
      return url.trim();
    }
  }
  return fallback;
}

function asImageAlt(
  explicitAlt: unknown,
  imageField: unknown,
  fallback: string
): string {
  if (typeof explicitAlt === "string" && explicitAlt.trim().length > 0) {
    return explicitAlt.trim();
  }
  if (
    typeof imageField === "object" &&
    imageField !== null &&
    "alt" in imageField
  ) {
    const alt = (imageField as { alt?: unknown }).alt;
    if (typeof alt === "string" && alt.trim().length > 0) {
      return alt.trim();
    }
  }
  return fallback;
}

function asRichText(
  value: unknown,
  fallbackText: string
): { text: string; html?: string } {
  if (typeof value === "object" && value !== null && "html" in value) {
    const rawHtml = (value as { html?: unknown }).html;
    if (typeof rawHtml === "string") {
      const trimmed = rawHtml.trim();
      const plain = trimmed
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/gi, " ")
        .trim();
      if (plain.length > 0) {
        return { text: fallbackText, html: trimmed };
      }
    }
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return { text: value.trim() };
  }

  return { text: fallbackText };
}

function isValidHotelIcon(icon: unknown): icon is FeatureHotel["icon"] {
  return icon === "renovacion" || icon === "alivio" || icon === "vitalidad";
}

function parseHotelFeatures(
  value: unknown,
  fallback: FeatureHotel[]
): FeatureHotel[] {
  if (!Array.isArray(value) || value.length === 0) return fallback;
  const parsed = value
    .filter(
      (item): item is { icon: FeatureHotel["icon"]; label: string } =>
        typeof item === "object" &&
        item !== null &&
        isValidHotelIcon((item as Record<string, unknown>).icon) &&
        typeof (item as Record<string, unknown>).label === "string" &&
        ((item as Record<string, unknown>).label as string).trim().length > 0
    )
    .map((item) => ({ icon: item.icon, label: item.label.trim() }));

  return parsed.length > 0 ? parsed : fallback;
}

function handleBuildApiError(context: string, error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[ikeda] Error en ${context}: ${message}`);
  if (import.meta.env.PROD) {
    throw new Error(
      `[ikeda] Fallo crítico en build de producción durante ${context}: ${message}`
    );
  }
}

function formatClpPrice(amount: number, currency = "CLP"): string {
  return `$${amount.toLocaleString("es-CL")} ${currency || "CLP"}`;
}

const EXCLUDED_CATEGORY_IDS = new Set<string>([
  "7b3b706e-e9b3-4f7a-949b-9ac37690f7c3", // Hotel
]);

/**
 * Obtiene los servicios activos desde `ikeda-monolith` (`catalog-api`) en build-time,
 * excluyendo categorías internas/no públicas (ej. Hotel).
 */
export async function getActiveServices(): Promise<ServiceCardItem[]> {
  const client = getIkedaClient();
  if (!client) return [];

  try {
    const result = await client.catalog.searchItems(
      criteria()
        .eq("is_active", true)
        .eq("item_type", "SERVICE")
        .orderBy("created_at", "asc")
        .paginate(1, 100)
    );

    const services = result.data.filter(
      (item): item is ServiceCatalogItem =>
        item.item_type === "SERVICE" &&
        item.is_active &&
        !(item.category_id && EXCLUDED_CATEGORY_IDS.has(item.category_id))
    );

    return services.map((service) => ({
      name: service.name,
      duration: `${service.duration_minutes} min`,
      description: service.description ?? "",
      price: formatClpPrice(service.base_price, service.currency),
      ...(service.image_url ? { imageUrl: service.image_url } : {}),
    }));
  } catch (error) {
    handleBuildApiError("getActiveServices", error);
    return [];
  }
}

/**
 * Obtiene todas las secciones PUBLISHED en una sola llamada a `content-api`
 * y las mapea por `section_key` con fallback por campo hacia `src/utils/data.ts`.
 */
export async function getPublishedSections(): Promise<LandingSectionsData> {
  const client = getIkedaClient();
  if (!client) return defaultLandingSections;

  try {
    const response = await client.content.listSections({ status: "PUBLISHED" });
    const sections: SiteSection[] = response.notModified ? [] : response.data;
    const byKey = new Map<string, Record<string, unknown>>();

    for (const section of sections) {
      if (section.status === "PUBLISHED" && section.content) {
        byKey.set(section.section_key, section.content);
      }
    }

    const hero = byKey.get("hero") ?? {};
    const bio = byKey.get("bio") ?? {};
    const hotel = byKey.get("hotel") ?? {};
    const cta = byKey.get("cta") ?? {};
    const contact = byKey.get("contact") ?? {};

    const heroImageField = pickField(hero, "image_url", "image-url", "imageUrl");
    const bioImageField = pickField(bio, "image_url", "image-url", "imageUrl");

    const bioDescription = asRichText(
      pickField(bio, "description"),
      defaultLandingSections.bio.description
    );

    return {
      hero: {
        accent: asNonEmptyString(
          pickField(hero, "accent"),
          defaultLandingSections.hero.accent
        ),
        title: asNonEmptyString(
          pickField(hero, "title"),
          defaultLandingSections.hero.title
        ),
        subtitle: asNonEmptyString(
          pickField(hero, "subtitle"),
          defaultLandingSections.hero.subtitle
        ),
        imageUrl: asImageUrl(
          heroImageField,
          defaultLandingSections.hero.imageUrl
        ),
        imageAlt: asImageAlt(
          pickField(hero, "image_alt", "image-alt", "imageAlt"),
          heroImageField,
          defaultLandingSections.hero.imageAlt
        ),
        badgeText: asNonEmptyString(
          pickField(hero, "badge_text", "badge-text", "badgeText"),
          defaultLandingSections.hero.badgeText
        ),
        linkText: asNonEmptyString(
          pickField(hero, "link_text", "link-text", "linkText"),
          defaultLandingSections.hero.linkText
        ),
        linkHref: asNonEmptyString(
          pickField(hero, "link_href", "link-href", "linkHref"),
          defaultLandingSections.hero.linkHref
        ),
      },
      bio: {
        name: asNonEmptyString(
          pickField(bio, "name"),
          defaultLandingSections.bio.name
        ),
        subtitle: asNonEmptyString(
          pickField(bio, "subtitle"),
          defaultLandingSections.bio.subtitle
        ),
        description: bioDescription.text,
        ...(bioDescription.html ? { descriptionHtml: bioDescription.html } : {}),
        signature: asNonEmptyString(
          pickField(bio, "signature"),
          defaultLandingSections.bio.signature
        ),
        imageUrl: asImageUrl(bioImageField, defaultLandingSections.bio.imageUrl),
        imageAlt: asImageAlt(
          pickField(bio, "image_alt", "image-alt", "imageAlt"),
          bioImageField,
          defaultLandingSections.bio.imageAlt
        ),
      },
      hotel: {
        title: asNonEmptyString(
          hotel.title,
          defaultLandingSections.hotel.title
        ),
        description: asNonEmptyString(
          hotel.description,
          defaultLandingSections.hotel.description
        ),
        imageUrl: asNonEmptyString(
          hotel.imageUrl,
          defaultLandingSections.hotel.imageUrl
        ),
        features: parseHotelFeatures(
          hotel.features,
          defaultLandingSections.hotel.features
        ),
      },
      cta: {
        title: asNonEmptyString(cta.title, defaultLandingSections.cta.title),
        text: asNonEmptyString(cta.text, defaultLandingSections.cta.text),
        buttonText: asNonEmptyString(
          cta.buttonText,
          defaultLandingSections.cta.buttonText
        ),
        imageUrl: asNonEmptyString(
          cta.imageUrl,
          defaultLandingSections.cta.imageUrl
        ),
        phone: asNonEmptyString(cta.phone, defaultLandingSections.cta.phone),
      },
      contact: {
        phone: asNonEmptyString(
          contact.phone,
          defaultLandingSections.contact.phone
        ),
        email: asNonEmptyString(
          contact.email,
          defaultLandingSections.contact.email
        ),
        instagram: asNonEmptyString(
          contact.instagram,
          defaultLandingSections.contact.instagram
        ),
        address: asNonEmptyString(
          contact.address,
          defaultLandingSections.contact.address
        ),
      },
    };
  } catch (error) {
    handleBuildApiError("getPublishedSections", error);
    return defaultLandingSections;
  }
}

async function fetchRemoteArticles(client: IkedaClient): Promise<Article[]> {
  const articles: Article[] = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage && page <= 20) {
    const result = await client.content.listArticles({
      status: "PUBLISHED",
      page,
      limit: 100,
    });
    articles.push(...result.data);
    hasNextPage = result.pagination.has_next_page;
    page += 1;
  }

  return articles;
}

function mapRemoteArticle(article: Article): MergedBlogPost {
  const dateSource = article.published_at ?? article.created_at;
  const fallbackImage = "/images/p2-s2-1.jpeg";

  return {
    source: "ikeda",
    slug: article.slug,
    title: article.title,
    description:
      article.seo?.meta_description ?? article.excerpt ?? article.title,
    pubDate: new Date(dateSource),
    author: article.author_name_snapshot ?? "Anette Lagos",
    image: article.cover_image_url ?? article.seo?.og_image_url ?? fallbackImage,
    category: article.category?.name,
    contentHtml: article.content_html,
    seo: {
      metaTitle: article.seo?.meta_title,
      metaDescription: article.seo?.meta_description,
      ogImageUrl: article.seo?.og_image_url ?? article.cover_image_url ?? undefined,
      canonicalUrl: article.seo?.canonical_url,
      noindex: article.seo?.noindex,
    },
  };
}

function mapLocalArticle(entry: CollectionEntry<"blog">): MergedBlogPost {
  return {
    source: "local",
    slug: entry.slug,
    title: entry.data.title,
    description: entry.data.description,
    pubDate: entry.data.pubDate,
    author: entry.data.author,
    image: entry.data.image,
    category: entry.data.category,
    localEntry: entry,
    seo: {
      metaTitle: entry.data.title,
      metaDescription: entry.data.description,
      ogImageUrl: entry.data.image,
    },
  };
}

/**
 * Fusiona los artículos PUBLISHED de `content-api` con los Markdown locales de `src/content/blog/`.
 * Si un `slug` existe en ambos, prevalece `content-api`.
 */
export async function getMergedBlogPosts(): Promise<MergedBlogPost[]> {
  if (mergedBlogCache) return mergedBlogCache;

  mergedBlogCache = (async () => {
    const localEntries = await getCollection("blog", ({ data }) => !data.draft);
    const bySlug = new Map<string, MergedBlogPost>();

    for (const entry of localEntries) {
      bySlug.set(entry.slug, mapLocalArticle(entry));
    }

    const client = getIkedaClient();
    if (client) {
      try {
        const remoteArticles = await fetchRemoteArticles(client);
        for (const article of remoteArticles) {
          bySlug.set(article.slug, mapRemoteArticle(article));
        }
      } catch (error) {
        handleBuildApiError("getMergedBlogPosts", error);
      }
    }

    return Array.from(bySlug.values()).sort(
      (a, b) => b.pubDate.valueOf() - a.pubDate.valueOf()
    );
  })();

  return mergedBlogCache;
}

/**
 * Obtiene un artículo individual fusionado por `slug` (prioridad a `content-api`).
 */
export async function getBlogPostBySlug(
  slug: string
): Promise<MergedBlogPost | undefined> {
  const posts = await getMergedBlogPosts();
  return posts.find((post) => post.slug === slug);
}
