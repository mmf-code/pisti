import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Replay } from "./replay";

export const metadata: Metadata = { title: "Ajan masası provası", robots: { index: false } };

export default function AgentRehearsalPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Replay />;
}
