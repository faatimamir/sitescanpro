export {};

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    plausible?: (event: string, props?: Record<string, any>) => void;
    umami?: {
      track: (event: string, data?: Record<string, any>) => void;
    };
    dataLayer?: any[];
  }
}
