"use client";

import { ScraperInfo, Products } from "@pc-builder/shared/crawler";
import Link from "next/link";
import { useState } from "react";

import axiosInstance from "@/lib/axios";

interface InteractiveToolsProps {
  scrapers: ScraperInfo[];
}

interface ProductItem {
  name: string;
  price?: number;
  link: string;
  img?: string | null;
  availability?: boolean;
}

interface ToolResponse {
  success: boolean;
  count: number;
  items?: ProductItem[];
}

interface AxiosErrorLike {
  response?: {
    data?: {
      message?: string;
    };
  };
}

type TabType = "extract" | "test";

export default function InteractiveTools({ scrapers }: InteractiveToolsProps) {
  const [activeTab, setActiveTab] = useState<TabType>("extract");

  // Tab 1: Manual Extract Form State
  const [extractUrl, setExtractUrl] = useState("");
  const [extractScraper, setExtractScraper] = useState("");
  const [extractProduct, setExtractProduct] = useState("");
  const [extractLoading, setExtractLoading] = useState(false);
  const [extractResult, setExtractResult] = useState<ToolResponse | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);

  // Tab 2: Scraper Test Form State
  const [testScraper, setTestScraper] = useState("");
  const [testProduct, setTestProduct] = useState("");
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState<ToolResponse | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  // Find supported products for selected scrapers
  const selectedExtractScraperObj = scrapers.find((s) => s.name === extractScraper);
  const extractSupportedProducts =
    selectedExtractScraperObj?.supportedProducts || Object.values(Products);

  const selectedTestScraperObj = scrapers.find((s) => s.name === testScraper);
  const testSupportedProducts =
    selectedTestScraperObj?.supportedProducts || Object.values(Products);

  // Handle Manual Extraction
  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extractUrl || !extractScraper || !extractProduct) {
      setExtractError("Please fill out all fields.");
      return;
    }

    try {
      setExtractLoading(true);
      setExtractError(null);
      setExtractResult(null);

      const response = await axiosInstance.post<ToolResponse>("/crawler/extract", {
        name: extractScraper,
        url: extractUrl,
        product: extractProduct,
      });

      setExtractResult(response.data);
    } catch (err: unknown) {
      console.error("Manual extraction failed:", err);
      const axiosErr = err as AxiosErrorLike;
      setExtractError(
        axiosErr.response?.data?.message || "Extraction failed. Check url or crawler logs."
      );
    } finally {
      setExtractLoading(false);
    }
  };

  // Handle First Page Test
  const handleTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testScraper || !testProduct) {
      setTestError("Please select both a scraper and a product.");
      return;
    }

    try {
      setTestLoading(true);
      setTestError(null);
      setTestResult(null);

      const response = await axiosInstance.post<ToolResponse>("/crawler/test", {
        name: testScraper,
        product: testProduct,
      });

      setTestResult(response.data);
    } catch (err: unknown) {
      console.error("Test crawl failed:", err);
      const axiosErr = err as AxiosErrorLike;
      setTestError(axiosErr.response?.data?.message || "Test crawl failed.");
    } finally {
      setTestLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Tab Selectors */}
      <div className="flex bg-card p-1.5 rounded-lg border border-border">
        <button
          type="button"
          onClick={() => setActiveTab("extract")}
          className={`flex-1 py-1.5 rounded text-xs font-semibold cursor-pointer transition-all ${
            activeTab === "extract"
              ? "bg-accent text-on-accent shadow-md"
              : "text-muted hover:text-text"
          }`}
        >
          Manual Extract
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("test")}
          className={`flex-1 py-1.5 rounded text-xs font-semibold cursor-pointer transition-all ${
            activeTab === "test"
              ? "bg-accent text-on-accent shadow-md"
              : "text-muted hover:text-text"
          }`}
        >
          Scraper Test
        </button>
      </div>

      {/* Tab 1: Manual Extract Panel */}
      {activeTab === "extract" && (
        <form onSubmit={handleExtract} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-muted font-semibold">Select Scraper</label>
            <select
              required
              value={extractScraper}
              onChange={(e) => {
                setExtractScraper(e.target.value);
                setExtractProduct(""); // reset product on scraper change
              }}
              className="bg-card border border-border rounded-lg p-2 text-xs text-text focus:outline-none focus:border-accent"
            >
              <option value="">-- Choose Scraper --</option>
              {scrapers.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name.toUpperCase()} ({s.domain})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-muted font-semibold">Product Type</label>
            <select
              required
              value={extractProduct}
              onChange={(e) => setExtractProduct(e.target.value)}
              disabled={!extractScraper}
              className="bg-card border border-border rounded-lg p-2 text-xs text-text focus:outline-none focus:border-accent disabled:opacity-50"
            >
              <option value="">-- Choose Product --</option>
              {extractSupportedProducts.map((p) => (
                <option key={p} value={p}>
                  {String(p).toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-muted font-semibold">Product Page URL</label>
            <input
              required
              type="url"
              placeholder="https://example.com/product/abc"
              value={extractUrl}
              onChange={(e) => setExtractUrl(e.target.value)}
              className="bg-card border border-border rounded-lg p-2 text-xs text-text placeholder-muted focus:outline-none focus:border-accent"
            />
          </div>

          {extractError && (
            <div className="text-danger text-xs bg-danger/20 border border-danger/50 p-2.5 rounded-lg">
              {extractError}
            </div>
          )}

          <button
            type="submit"
            disabled={extractLoading || !extractScraper || !extractProduct || !extractUrl}
            className="w-full py-2 bg-accent hover:bg-accent-hover disabled:bg-well disabled:text-muted text-on-accent font-semibold text-xs rounded-lg transition-colors cursor-pointer shadow-md inline-flex items-center justify-center gap-1.5"
          >
            {extractLoading && (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            Extract & Save to DB
          </button>

          {/* Extract Result Display */}
          {extractResult && (
            <div className="bg-background border border-border rounded-lg p-3 mt-2 flex flex-col gap-2">
              <span className="text-xs text-success font-semibold flex items-center gap-1">
                ✓ Extracted Successfully ({extractResult.count} items persisted)
              </span>
              {extractResult.items && extractResult.items.length > 0 && (
                <div className="flex flex-col gap-1 text-[11px] text-text">
                  <div className="font-bold text-text border-b border-border pb-1">
                    {extractResult.items[0].name}
                  </div>
                  <div>
                    Price:{" "}
                    <span className="text-success font-bold">
                      {extractResult.items[0].price?.toLocaleString()} VND
                    </span>
                  </div>
                  <div className="truncate text-muted">
                    Link:{" "}
                    <Link
                      href={extractResult.items[0].link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-accent-link hover:underline"
                    >
                      {extractResult.items[0].link}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </form>
      )}

      {/* Tab 2: Scraper Test Panel */}
      {activeTab === "test" && (
        <form onSubmit={handleTest} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-muted font-semibold">Select Scraper</label>
            <select
              required
              value={testScraper}
              onChange={(e) => {
                setTestScraper(e.target.value);
                setTestProduct(""); // reset product on scraper change
              }}
              className="bg-card border border-border rounded-lg p-2 text-xs text-text focus:outline-none focus:border-accent"
            >
              <option value="">-- Choose Scraper --</option>
              {scrapers.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name.toUpperCase()} ({s.domain})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-muted font-semibold">Product Type</label>
            <select
              required
              value={testProduct}
              onChange={(e) => setTestProduct(e.target.value)}
              disabled={!testScraper}
              className="bg-card border border-border rounded-lg p-2 text-xs text-text focus:outline-none focus:border-accent disabled:opacity-50"
            >
              <option value="">-- Choose Product --</option>
              {testSupportedProducts.map((p) => (
                <option key={p} value={p}>
                  {String(p).toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {testError && (
            <div className="text-danger text-xs bg-danger/20 border border-danger/50 p-2.5 rounded-lg">
              {testError}
            </div>
          )}

          <button
            type="submit"
            disabled={testLoading || !testScraper || !testProduct}
            className="w-full py-2 bg-accent hover:bg-accent-hover disabled:bg-well disabled:text-muted text-on-accent font-semibold text-xs rounded-lg transition-colors cursor-pointer shadow-md inline-flex items-center justify-center gap-1.5"
          >
            {testLoading && (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            Run First Page Test
          </button>

          {/* Test Result Display */}
          {testResult && (
            <div className="bg-background border border-border rounded-lg p-3 mt-2 flex flex-col gap-3">
              <span className="text-xs text-success font-semibold">
                ✓ Test Completed ({testResult.count} items found)
              </span>

              {testResult.items && testResult.items.length > 0 ? (
                <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                  <span className="text-[10px] text-muted border-b border-border pb-1 font-bold uppercase tracking-wider">
                    First 5 Extracted Items:
                  </span>
                  {testResult.items.slice(0, 5).map((item, i) => (
                    <div
                      key={i}
                      className="text-[10px] bg-card border border-border p-2 rounded flex flex-col gap-0.5"
                    >
                      <div className="font-bold text-text line-clamp-1">{item.name}</div>
                      <div className="text-success font-semibold">
                        {item.price?.toLocaleString()} VND
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-muted italic">No products found on page 1.</span>
              )}
            </div>
          )}
        </form>
      )}
    </div>
  );
}
