import { Hero } from "@/components/hero";
import { BrandStory } from "@/components/brand-story";
import { LimitedEdition } from "@/components/limited-edition";
import { Catalog } from "@/components/catalog";
import { Newsletter } from "@/components/newsletter";

export default function Home() {
  return (
    <>
      <Hero />
      <BrandStory />
      <LimitedEdition />
      <Catalog />
      <Newsletter />
    </>
  );
}
