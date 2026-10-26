/// <reference types="vite/client" />

// Convex functions are stored under src/convex in this repository.
// Exclude test files and dotted helper files from the runtime module registry.
export const modules = import.meta.glob("./**/!(*.*.*)*.*s");
