import type { ComponentType } from "react";
import type { PageContent } from "@/lib/content";
import type { SiteConfig, SiteLocale, Route } from "@/lib/site-config";
import { ContactPage, HomeToolPage, InteriorPage } from "./NativePages";

export type NativePageProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
  locale?: SiteLocale;
};

/**
 * Every declared route has an authored native body. Keys are both with and
 * without a trailing slash so PageRenderer's normalized lookup always hits.
 */
export const nativeRoutes: Record<string, ComponentType<NativePageProps>> = {
  "/": HomeToolPage,
  "/contact": ContactPage,
  "/contact/": ContactPage,
  "/privacy": InteriorPage,
  "/privacy/": InteriorPage,
  "/terms": InteriorPage,
  "/terms/": InteriorPage,
  "/cookies": InteriorPage,
  "/cookies/": InteriorPage,
};

export default nativeRoutes;
