import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BakePage } from '@/components/BakePage';
import { bakes } from '@/lib/menu';

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => bakes.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const bake = bakes.find((b) => b.id === id);
  return bake ? { title: bake.name, description: bake.short } : {};
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const bake = bakes.find((b) => b.id === id);
  if (!bake) notFound();
  return <BakePage bake={bake} />;
}
