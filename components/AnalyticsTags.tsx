"use client";

import { useEffect } from "react";
import siteConfig from "@/lib/site-config.json";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  cloudflare?: string;
  gtm?: string;
  plausible?: { src?: string; domain?: string };
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

export function AnalyticsTags() {
  useEffect(() => {
    const tags = (siteConfig as { analyticsTags?: AnalyticsTags }).analyticsTags;
    if (!tags) return;
    const buildEnv = process.env.NEXT_PUBLIC_BUILD_ENV || "";
    const host = window.location.hostname.toLowerCase();
    const isWorkersHost = host.endsWith(".workers.dev");
    const isLocal = host === "localhost" || host === "127.0.0.1";
    const isPreviewHost = /preview|staging/.test(host);
    if (buildEnv === "preview" || isLocal || isWorkersHost || isPreviewHost) return;

    if (tags.ga4 && /^G-[A-Z0-9]+$/i.test(tags.ga4)) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`;
      document.head.appendChild(s);
    }
    if (tags.gtm && /^GTM-[A-Z0-9]+$/i.test(tags.gtm)) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`;
      document.head.appendChild(s);
    }
    if (tags.clarity) {
      window.clarity = window.clarity || function () {
        // eslint-disable-next-line prefer-rest-params
        ((window.clarity as unknown as { q?: unknown[] }).q = (window.clarity as unknown as { q?: unknown[] }).q || []).push(arguments);
      };
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`;
      document.head.appendChild(s);
    }
    if (tags.cloudflare) {
      const s = document.createElement("script");
      s.defer = true;
      s.src = "https://static.cloudflareinsights.com/beacon.min.js";
      s.setAttribute("data-cf-beacon", JSON.stringify({ token: tags.cloudflare }));
      document.head.appendChild(s);
    }
    if (tags.plausible?.src && tags.plausible?.domain) {
      try {
        const url = new URL(tags.plausible.src);
        if (url.protocol === "https:") {
          const s = document.createElement("script");
          s.defer = true;
          s.src = url.toString();
          s.setAttribute("data-domain", tags.plausible.domain);
          document.head.appendChild(s);
        }
      } catch {
        // Invalid URL: skip Plausible.
      }
    }
  }, []);

  return null;
}
