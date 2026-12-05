import { HomeView } from "@/features/homepage/server/components/home-view";

export const dynamic = "force-static";
export const revalidate = 300;

export default function HomePage() {
  return <HomeView />;
}




