import type { Metadata } from "next"
import { ContentPage, buildMetadata } from "@/components/ContentPage"

export const instant = false

export function generateMetadata(): Promise<Metadata> {
  return buildMetadata("membership")
}

export default function Page() {
  return <ContentPage slug="membership" />
}
