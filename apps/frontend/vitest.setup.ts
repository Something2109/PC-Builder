import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

import { setFallbackI18n } from "@/i18n/client";
import { messagesOf } from "@/i18n/messages";

import "@testing-library/jest-dom/vitest";

// The components are drawn without the layout, so in English.
setFallbackI18n({ locale: "en", messages: messagesOf("en") });

// jsdom has no layout, so nothing to scroll
Element.prototype.scrollIntoView = () => {};

afterEach(() => cleanup());
