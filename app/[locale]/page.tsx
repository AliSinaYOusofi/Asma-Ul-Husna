import { names } from "@/data/names/catalog";
import { NamePage } from "@/features/names/NamePage";
import { publicMetadata } from "@/lib/site-metadata";

export const generateMetadata = () => publicMetadata("/");

export default function Home() {
  return <NamePage name={names[0]} linkToName />;
}
