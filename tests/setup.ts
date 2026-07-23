import '@testing-library/jest-dom/vitest';

// jsdom does not implement scrollIntoView; the Reader calls it on the active segment.
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

