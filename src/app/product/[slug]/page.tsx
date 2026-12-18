import type { Metadata } from "next";
import ProductDetailsClient from "@/components/product/ProductDetailsClient";
import { initialPerfumeCatalog } from "@/data/perfumeCatalog";
import { siteConfig } from "@/data/siteConfig";
import { assetsConfig } from "@/config";
import { readDbAsync } from "@/lib/db";
import { Product } from "@/data/products";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = true;

function getFallbackProduct(slug: string): Product {
  const formattedName = slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return {
    id: slug,
    slug,
    name: formattedName || "3Uqab Fragrance",
    category: "Unisex Collection",
    price: 2000,
    image: assetsConfig.logo,
    gallery: [assetsConfig.logo],
    sizes: ["15ml", "30ml", "50ml", "100ml"],
    inStock: true,
    rating: 5,
    reviewsCount: 12,
    shortBullets: [],
    description: [],
    sku: "3UQ-EDP",
  };
}

async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    const db = await readDbAsync();
    const all =
      Array.isArray(db.products) && db.products.length > 0
        ? db.products
        : initialPerfumeCatalog;
    return all.find((p) => p.slug === slug) || null;
  } catch {
    return initialPerfumeCatalog.find((p) => p.slug === slug) || null;
  }
}

export function generateStaticParams() {
  return initialPerfumeCatalog.map((p) => ({
    slug: p.slug,
  }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product =
    (await getProductBySlug(slug)) ||
    initialPerfumeCatalog.find((p) => p.slug === slug) ||
    getFallbackProduct(slug);

  const productUrl = `${siteConfig.url}/product/${product.slug}`;
  const formattedPrice = `Rs ${Number(product.price).toLocaleString("en-PK")}`;
  const notesSummary = [
    product.notes?.top ? `Top: ${product.notes.top}` : "",
    product.notes?.heart ? `Heart: ${product.notes.heart}` : "",
    product.notes?.base ? `Base: ${product.notes.base}` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  const productDesc =
    product.description?.[0] ||
    `Buy authentic ${product.name} (${product.category}) by 3Uqab Perfume in Karachi, Pakistan. Long-lasting luxury fragrance starting at ${formattedPrice}. ${notesSummary ? `${notesSummary}. ` : ""}Available in 15ml, 30ml, 50ml, and 100ml. Same-day delivery in Karachi & nationwide Cash on Delivery across Pakistan.`;

  const imageUrl = product.image.startsWith("http")
    ? product.image
    : `${siteConfig.url}${product.image}`;

  const productKeywords = [
    product.name,
    `${product.name} perfume`,
    `${product.name} price in Pakistan`,
    `buy ${product.name} Karachi`,
    "3Uqab Perfume",
    "Three Uqab",
    product.category,
    "perfumes in Karachi",
    "long lasting perfume Pakistan",
    "Pakistani perfume brand",
    "Arabian Oud Karachi",
    "Cash on delivery perfume Karachi",
  ];

  return {
    title: `${product.name} | 3Uqab Perfume Karachi Pakistan`,
    description: productDesc,
    keywords: productKeywords,
    alternates: {
      canonical: productUrl,
    },
    openGraph: {
      title: `${product.name} | 3Uqab Perfume Karachi`,
      description: productDesc,
      url: productUrl,
      siteName: siteConfig.name,
      locale: "en_PK",
      type: "website",
      images: [
        {
          url: imageUrl,
          width: 800,
          height: 800,
          alt: `${product.name} - 3Uqab Perfume Karachi`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | 3Uqab Perfume Karachi`,
      description: productDesc,
      images: [imageUrl],
    },
  };
}

export default async function ProductDetailsPage({ params }: PageProps) {
  const { slug } = await params;
  const product =
    (await getProductBySlug(slug)) ||
    initialPerfumeCatalog.find((p) => p.slug === slug) ||
    getFallbackProduct(slug);

  const productUrl = `${siteConfig.url}/product/${product.slug}`;
  const imageUrls = (product.gallery && product.gallery.length > 0
    ? product.gallery
    : [product.image]
  ).map((img) => (img.startsWith("http") ? img : `${siteConfig.url}${img}`));

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: imageUrls,
    description:
      (product.description || []).join(" ") ||
      `${product.name} handcrafted luxury fragrance by 3Uqab Perfume in Karachi, Pakistan.`,
    sku: product.sku,
    mpn: product.sku,
    brand: {
      "@type": "Brand",
      name: "3Uqab Perfume",
      logo: `${siteConfig.url}/assets/images/logo/3uqab-perfume-logo.png`,
    },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "PKR",
      price: product.price,
      priceValidUntil: "2028-12-31",
      itemCondition: "https://schema.org/NewCondition",
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Store",
        name: "3Uqab Perfume",
        url: siteConfig.url,
        telephone: siteConfig.contact.phone,
        address: {
          "@type": "PostalAddress",
          streetAddress: siteConfig.contact.streetAddress,
          addressLocality: "Karachi",
          addressRegion: "Sindh",
          postalCode: "74400",
          addressCountry: "PK",
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "PK",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 7,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/FreeReturn",
      },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: "0",
          currency: "PKR",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "PK",
        },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: {
            "@type": "QuantitativeValue",
            minValue: 0,
            maxValue: 1,
            unitCode: "DAY",
          },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: 1,
            maxValue: 3,
            unitCode: "DAY",
          },
        },
      },
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating || 5,
      reviewCount: product.reviewsCount || 12,
    },
  };

  const breadcrumbsJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteConfig.url,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Shop",
        item: `${siteConfig.url}/shop`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.category,
        item: `${siteConfig.url}/shop?category=${encodeURIComponent(product.category)}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: product.name,
        item: productUrl,
      },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `How long does ${product.name} perfume last?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${product.name} by 3Uqab is formulated with a high perfume oil concentration, providing 10 to 14+ hours of exceptional projection and longevity suited for Pakistan's warm climate.`,
        },
      },
      {
        "@type": "Question",
        name: `Can I get Cash on Delivery (COD) for ${product.name} in Karachi and other cities in Pakistan?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Yes, 3Uqab offers Cash on Delivery (COD) across Pakistan. In Karachi, orders are delivered same-day or within 24 hours, while other cities (Lahore, Islamabad, Rawalpindi, Faisalabad, etc.) receive delivery within 2 to 4 business days.`,
        },
      },
      {
        "@type": "Question",
        name: `What bottle sizes are available for ${product.name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${product.name} is available in 4 sizes: 15ml, 30ml, 50ml, and 100ml. You can select your preferred size and order directly from 3Uqab's official store.`,
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <ProductDetailsClient product={product} />
    </>
  );
}
