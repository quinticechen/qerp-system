import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
// Starts in zh-TW, so tests find elements by their Chinese text
import "@/i18n";

afterEach(() => {
  cleanup();
});

// Radix UI primitives rely on browser APIs that jsdom does not implement
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};
