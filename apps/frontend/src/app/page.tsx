import { Products } from "@pc-builder/shared/part";
import Image from "next/image";
import Link from "next/link";
import React from "react";

import { SearchBar } from "@/layout/SearchBar";
import { SurfaceLink } from "@/ui/Surface";
import { getAvailableProducts, getTopicsWithArticles, hasSampleBuilds } from "@/utils/catalog";

const categories = [
  {
    name: "Processors",
    part: Products.CPU,
    icon: "cpu",
    desc: "Intel Core & AMD Ryzen CPUs",
  },
  {
    name: "Graphics Cards",
    part: Products.GRAPHIC_CARD,
    icon: "graphic_card",
    desc: "NVIDIA RTX & AMD Radeon GPUs",
  },
  {
    name: "Motherboards",
    part: Products.MAIN,
    icon: "mainboard",
    desc: "AM4, AM5, LGA 1700 boards",
  },
  {
    name: "Memory (RAM)",
    part: Products.RAM,
    icon: "ram",
    desc: "DDR4 & DDR5 memory kits",
  },
  {
    name: "Solid State Drives",
    part: Products.SSD,
    icon: "ssd",
    desc: "High-speed NVMe & SATA SSDs",
  },
  {
    name: "Power Supplies",
    part: Products.PSU,
    icon: "psu",
    desc: "80+ Gold, Platinum power units",
  },
  {
    name: "PC Cases",
    part: Products.CASE,
    icon: "case",
    desc: "ATX, Micro-ATX, and ITX cases",
  },
  {
    name: "Coolers",
    part: Products.COOLER,
    icon: "cooler",
    desc: "Air coolers & liquid AIOs",
  },
];

export default async function Page() {
  const [products, topics, hasSamples] = await Promise.all([
    getAvailableProducts(),
    getTopicsWithArticles(),
    hasSampleBuilds(),
  ]);
  const hasGuides = topics.includes("guide");

  return (
    <div className="w-full space-y-16 py-8">
      {/* Hero Section */}
      <section className="relative text-center max-w-4xl mx-auto space-y-6 px-4">
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-none">
          Build Your Ultimate <span className="text-accent-link">Dream PC</span>
        </h1>

        <p className="text-lg md:text-xl text-text/70 max-w-2xl mx-auto leading-relaxed">
          Create, customize, and check compatibility for your next custom computer build with our
          intelligent planning system.
        </p>

        <div className="w-full max-w-2xl mx-auto pt-4">
          <SearchBar />
        </div>
      </section>

      {/* Main Call to Actions */}
      <section className="grid grid-cols-1 md:grid-flow-col md:auto-cols-fr gap-6 max-w-5xl mx-auto px-4">
        <SurfaceLink href="/build" className="p-8">
          <h3 className="text-xl font-bold mb-2 group-hover:text-accent-link transition-colors">
            Start A New Build &rarr;
          </h3>
          <p className="text-sm text-text/70 leading-relaxed">
            Jump into our step-by-step system builder. Select CPU, GPU, motherboard, and see
            compatibility flags.
          </p>
        </SurfaceLink>

        {hasSamples && (
          <SurfaceLink href="/build/samples" className="p-8">
            <h3 className="text-xl font-bold mb-2 group-hover:text-accent-link transition-colors">
              Sample Builds &rarr;
            </h3>
            <p className="text-sm text-text/70 leading-relaxed">
              Start from a complete PC for games, work or study, then change what you want.
            </p>
          </SurfaceLink>
        )}

        <SurfaceLink href="/part" className="p-8">
          <h3 className="text-xl font-bold mb-2 group-hover:text-accent-link transition-colors">
            Explore Hardware Directory &rarr;
          </h3>
          <p className="text-sm text-text/70 leading-relaxed">
            Browse through thousands of individual parts with detailed specifications.
          </p>
        </SurfaceLink>

        {hasGuides && (
          <SurfaceLink href="/guide" className="p-8">
            <h3 className="text-xl font-bold mb-2 group-hover:text-accent-link transition-colors">
              Builder Guides &rarr;
            </h3>
            <p className="text-sm text-text/70 leading-relaxed">
              New to PC building? Read expert guides, curated configuration recommendations, and
              building tutorials.
            </p>
          </SurfaceLink>
        )}
      </section>

      {/* Hardware Categories Grid */}
      <section className="space-y-6 max-w-6xl mx-auto px-4">
        <div className="flex flex-row justify-between items-end">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Browse by Category</h2>
            <p className="text-sm text-text/70 mt-1">
              Select a component class to inspect details and specifications
            </p>
          </div>
          <Link
            href="/part"
            className="text-sm text-accent-link hover:text-accent-link font-semibold transition-colors"
          >
            All Parts &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories
            .filter((cat) => products.includes(cat.part))
            .map((cat) => (
              <SurfaceLink key={cat.part} href={`/part/${cat.part}`} className="flex flex-col">
                <div className="flex items-center gap-3 mb-3">
                  <div className="size-10 rounded-xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/10 transition-colors">
                    <Image
                      src={`/images/icons/${cat.icon}.png`}
                      alt={cat.name}
                      width={24}
                      height={24}
                      className="dark:invert group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <h4 className="font-bold text-text group-hover:text-accent-link transition-colors">
                    {cat.name}
                  </h4>
                </div>
                <p className="text-sm text-text/65 leading-normal mt-auto">{cat.desc}</p>
              </SurfaceLink>
            ))}
        </div>
      </section>
    </div>
  );
}
