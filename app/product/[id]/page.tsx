import Store from "@/components/Store";
import { products, find } from "@/lib/collection";
export const generateStaticParams = () => products.map(({ id }) => ({ id }));
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props) {
  return { title: find((await params).id).name + " — ORSENNE" };
}
export default async function Product({ params }: Props) {
  return <Store productId={(await params).id} />;
}
