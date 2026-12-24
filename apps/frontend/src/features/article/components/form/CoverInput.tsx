"use client";

import React, { useState, useRef } from "react";

import { useImageUpload } from "@/hooks/useImageUpload";

const PRESET_COVERS = [
  "linear-gradient(to right, #8b5cf6, #6366f1)", // Indigo Purple
  "linear-gradient(to right, #f97316, #ec4899)", // Pink Sunset
  "linear-gradient(to right, #14b8a6, #10b981)", // Green Teal
  "linear-gradient(to right, #475569, #1e293b)", // Steel Dark
  "linear-gradient(to right, #f59e0b, #e11d48)", // Sunfire
];

interface CoverInputProps {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}

export function CoverInput({ value, onChange }: CoverInputProps) {
  const [showCoverSelector, setShowCoverSelector] = useState(false);
  const { upload: uploadCover, isUploading: isCoverUploading } = useImageUpload();
  const coverFileInputRef = useRef<HTMLInputElement>(null);

  const handlePresetCover = (preset: string) => {
    onChange(preset);
    setShowCoverSelector(false);
  };

  const handleCustomCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadCover(file, "covers");
      onChange(url);
      setShowCoverSelector(false);
    } catch (err) {
      console.error("Failed to upload cover:", err);
      alert("Cover image upload failed.");
    }
  };

  return (
    <div className="w-full h-full rounded-3xl overflow-hidden bg-well border border-border shadow-inner group relative">
      {value ? (
        value.startsWith("linear-gradient") ? (
          <div className="w-full h-full" style={{ background: value }} />
        ) : (
          <img src={value} alt="Cover" className="w-full h-full object-cover" />
        )
      ) : (
        <div className="w-full h-full bg-well flex items-center justify-center border-2 border-dashed border-border rounded-3xl">
          <span className="text-sm text-muted">No cover image</span>
        </div>
      )}

      <div className="absolute inset-0 bg-black/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity gap-2 backdrop-blur-[1px]">
        <button
          type="button"
          onClick={() => setShowCoverSelector(!showCoverSelector)}
          className="bg-card/90 text-text hover:bg-card text-sm font-semibold px-4 py-2 rounded-xl shadow-md transition-colors"
        >
          Change Cover
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="bg-danger-solid text-on-accent hover:bg-danger-solid text-sm font-semibold px-4 py-2 rounded-xl shadow-md transition-colors"
          >
            Remove Cover
          </button>
        )}
      </div>

      {showCoverSelector && (
        <div className="absolute inset-0 bg-card backdrop-blur-sm flex items-center justify-center p-4 z-20">
          <div className="bg-card border border-border rounded-2xl p-4 max-w-sm w-full space-y-4 shadow-xl">
            <h4 className="text-sm font-bold text-text">Choose Cover Layout</h4>

            <div className="grid grid-cols-5 gap-2">
              {PRESET_COVERS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePresetCover(preset)}
                  className="h-10 rounded-lg shadow-sm border border-black/10"
                  style={{ background: preset }}
                />
              ))}
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-border">
              <input
                type="file"
                accept="image/*"
                ref={coverFileInputRef}
                className="hidden"
                onChange={handleCustomCover}
              />
              <button
                type="button"
                disabled={isCoverUploading}
                onClick={() => coverFileInputRef.current?.click()}
                className="w-full text-center py-2 bg-accent/10 hover:bg-accent/10 text-accent-link font-semibold text-sm rounded-xl transition-colors disabled:opacity-50"
              >
                {isCoverUploading ? "Uploading cover..." : "Upload custom photo"}
              </button>
              <button
                type="button"
                onClick={() => setShowCoverSelector(false)}
                className="w-full text-center py-2 hover:bg-well text-muted font-medium text-sm rounded-xl transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
