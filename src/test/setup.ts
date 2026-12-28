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

// jsdom has no ResizeObserver; Radix's checkbox measures itself with it inside a form
globalThis.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
};
