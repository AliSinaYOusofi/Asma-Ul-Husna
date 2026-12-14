import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getNameBySlug, getNameTranslation, names } from "@/data/names/catalog";
import { NamePage } from "@/features/names/NamePage";
import { publicMetadata } from "@/lib/site-metadata";

export function generateStaticParams() {
  return names.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/names/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const name = getNameBySlug(slug);

  if (!name) return { title: "Name not found", robots: { index: false } };

  const meaning = getNameTranslation(name, "en")?.meaning?.text;
  const description = meaning
    ? `${name.transliteration} (${name.arabic}): ${meaning}. Read the Arabic and hear its pronunciation.`
    : `Read ${name.transliteration} (${name.arabic}) and hear its pronunciation.`;

  return publicMetadata(`/names/${name.slug}`, name.transliteration, description);
}

export default async function IndividualNamePage({ params }: PageProps<"/names/[slug]">) {
  const { slug } = await params;
  const name = getNameBySlug(slug);
  if (!name) notFound();

  return <NamePage name={name} />;
}
