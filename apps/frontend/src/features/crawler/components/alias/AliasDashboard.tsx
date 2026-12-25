"use client";

import Link from "next/link";
import { useState } from "react";

import { AliasDraft, AliasesTab } from "./AliasesTab";
import { LearnerLogsTab } from "./LearnerLogsTab";

const TABS = { aliases: "Manage Aliases", logs: "Learner Logs" };

type Tab = keyof typeof TABS;

export default function AliasDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>("aliases");
  const [draft, setDraft] = useState<AliasDraft | null>(null);

  const openTab = (tab: Tab, nextDraft: AliasDraft | null = null) => {
    setActiveTab(tab);
    setDraft(nextDraft);
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-6xl mx-auto p-4 md:p-6 text-text bg-card rounded-3xl shadow-soft">
      {/* Header */}
      <div className="flex flex-row justify-between items-center border-b border-border pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-text tracking-tight">
            Alias Registry Dashboard
          </h1>
          <p className="text-xs md:text-sm text-muted mt-1">
            Configure raw spec mapping mappings and review auto-learned keys from crawler processes.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/mapper"
            className="px-3.5 py-1.5 rounded-lg border border-border bg-well text-xs font-semibold text-text hover:text-text hover:bg-border hover:border-border transition-all shadow-md cursor-pointer"
          >
            Open Specs Mapper
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-background p-1.5 rounded-lg border border-border w-full max-w-md">
        {(Object.keys(TABS) as Tab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={activeTab === tab}
            onClick={() => openTab(tab)}
            className={`flex-1 py-2 rounded text-xs font-bold cursor-pointer transition-all ${
              activeTab === tab
                ? "bg-accent text-on-accent shadow-md"
                : "text-muted hover:text-text"
            }`}
          >
            {TABS[tab]}
          </button>
        ))}
      </div>

      {activeTab === "aliases" ? (
        <AliasesTab draft={draft} onDraftChange={setDraft} />
      ) : (
        <LearnerLogsTab onSelect={(alias) => openTab("aliases", alias)} />
      )}
    </div>
  );
}
