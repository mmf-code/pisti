import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BRAND } from "@/lib/brand";
import { settleStale } from "@/lib/kit";
import { getKit } from "@/lib/store";
import { Workbench } from "./workbench";

export async function generateMetadata(props: PageProps<"/kit/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const kit = await getKit(id);
  const name = kit?.product?.name;
  return { title: name ? `${name} satış kiti | ${BRAND.name}` : `Satış kiti | ${BRAND.name}` };
}

export default async function KitPage(props: PageProps<"/kit/[id]">) {
  await connection();
  const { id } = await props.params;
  const kit = await getKit(id);
  if (!kit) notFound();
  return <Workbench initial={settleStale(kit)} />;
}
