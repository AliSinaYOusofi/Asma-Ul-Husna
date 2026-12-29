import { defaultLocale } from "@/i18n/locales";
import NotFound from "./[locale]/not-found";
import { SiteDocument } from "./SiteDocument";

export { viewport } from "./SiteDocument";
export { generateMetadata } from "./[locale]/not-found";

export default function GlobalNotFound() {
  return <SiteDocument locale={defaultLocale}><NotFound /></SiteDocument>;
}
