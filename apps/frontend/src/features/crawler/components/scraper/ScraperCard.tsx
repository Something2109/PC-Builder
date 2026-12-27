"use client";

import { ScraperInfo, CrawlerSession, CrawlState, ScraperType } from "@pc-builder/shared/crawler";
import Link from "next/link";
import { useState } from "react";

interface ScraperCardProps {
  scraper: ScraperInfo;
  session?: CrawlerSession;
  actionInProgress: string | null;
  onStart: (name: string, selectedProducts: string[], skipKnown: boolean) => Promise<void>;
  onStop: (name: string) => Promise<void>;
}

export default function ScraperCard({
  scraper,
  session,
  actionInProgress,
  onStart,
  onStop,
}: ScraperCardProps) {
  const { name, domain, type, supportedProducts = [] } = scraper;
  const isCrawling = session?.state === CrawlState.CRAWLING;

  // Initialize selected products with all supported products directly
  const [selectedProducts, setSelectedProducts] = useState<string[]>(supportedProducts);

  const [skipKnown, setSkipKnown] = useState(false);

  const toggleProduct = (product: string) => {
    if (isCrawling) return; // Cannot change config during active crawls
    setSelectedProducts((prev) =>
      prev.includes(product) ? prev.filter((p) => p !== product) : [...prev, product]
    );
  };

  const handleStart = () => {
    if (selectedProducts.length === 0) return;
    onStart(name, selectedProducts, skipKnown);
  };

  const isCurrentScraperAction = actionInProgress?.endsWith(`-${name}`);

  return (
    <div className="flex flex-col justify-between bg-well rounded-2xl p-6 relative overflow-hidden group">
      {/* Background Hover Accent */}

      <div>
        {/* Scraper Card Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-text uppercase tracking-wider">{name}</h3>
            <Link
              href={domain}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-accent-link hover:underline inline-flex items-center gap-1 mt-0.5 break-all"
            >
              {domain}
              <svg
                className="w-3 h-3 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
            </Link>
          </div>

          {/* Scraper Type Badge */}
          <span
            className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
              type === ScraperType.SELLERS
                ? "bg-success/10 text-success border border-success/20"
                : "bg-accent/10 text-accent-link border border-accent/20"
            }`}
          >
            {type}
          </span>
        </div>

        {/* Product Targets Selection */}
        <div className="mb-6">
          <span className="text-muted text-xs font-semibold block mb-2">Target Products:</span>
          {supportedProducts.length === 0 ? (
            <span className="text-muted text-xs italic">
              No specific products specified (generic crawl)
            </span>
          ) : (
            <div className="flex flex-wrap gap-2">
              {supportedProducts.map((product) => {
                const isChecked = selectedProducts.includes(product);
                return (
                  <button
                    key={product}
                    type="button"
                    disabled={isCrawling}
                    onClick={() => toggleProduct(product)}
                    className={`px-2.5 py-1 rounded text-xs border transition-colors cursor-pointer flex items-center gap-1.5 ${
                      isChecked
                        ? "bg-accent/10 border-accent text-accent-link"
                        : "bg-well border-border text-muted hover:bg-well"
                    } ${isCrawling ? "opacity-60 cursor-not-allowed" : ""}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${isChecked ? "bg-accent" : "bg-muted"}`}
                    />
                    {product}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* The prices of a shop are always read again */}
      {type === ScraperType.PARTS && (
        <label className="flex items-center gap-2 mt-auto mb-3 text-xs text-muted cursor-pointer">
          <input
            type="checkbox"
            className="accent-accent"
            checked={skipKnown}
            disabled={isCrawling}
            onChange={(event) => setSkipKnown(event.target.checked)}
          />
          Skip the products already saved
        </label>
      )}

      {/* Scraper Action Panel */}
      <div className="flex items-center gap-3 pt-3 border-t border-border">
        {isCrawling ? (
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2 text-xs text-accent-link font-semibold">
              <span className="h-2 w-2 rounded-full bg-accent animate-ping" />
              <span>Crawling...</span>
            </div>
            <button
              type="button"
              disabled={isCurrentScraperAction}
              onClick={() => onStop(name)}
              className="px-4 py-1.5 bg-danger-solid hover:bg-danger-solid disabled:bg-danger/10 disabled:text-danger font-semibold text-xs text-on-accent rounded-lg transition-colors cursor-pointer shadow-md inline-flex items-center gap-1.5"
            >
              {isCurrentScraperAction && (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              Stop Crawl
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={selectedProducts.length === 0 || isCurrentScraperAction}
            onClick={handleStart}
            className="w-full py-2 bg-accent hover:bg-accent-hover disabled:bg-well disabled:border-border disabled:text-muted text-on-accent border border-transparent font-semibold text-xs rounded-lg transition-colors cursor-pointer shadow-md inline-flex items-center justify-center gap-1.5"
          >
            {isCurrentScraperAction && (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            Start Background Crawl
          </button>
        )}
      </div>
    </div>
  );
}
