export const shades = {
  Vermilion: "#a51318",
  Ivory: "#dad1bd",
  Onyx: "#24252a",
  Clay: "#825449",
  Ice: "#c7ced2",
  Bone: "#e3decd",
  Slate: "#303030",
  Moss: "#535946",
  Carbon: "#45413e",
  Marl: "#766d67",
  Olive: "#44493a",
  Midnight: "#212839",
  Oxblood: "#66272b",
  Espresso: "#503227",
  Ink: "#303035",
  Indigo: "#526172",
  Sand: "#c3ae8e",
  Graphite: "#343236",
  Ash: "#898781",
};
export type Shade = keyof typeof shades;
export type Product = {
  id: string;
  name: string;
  price: number;
  category: "Outerwear" | "Tops" | "Bottoms";
  colors: Shade[];
  fabric: string;
  description: string;
  fit: string;
};
export const products: Product[] = [
  {
    id: "serein",
    name: "Serein Down Jacket",
    price: 18500,
    category: "Outerwear",
    colors: ["Vermilion", "Onyx", "Ivory", "Ice"],
    fabric: "Nylon",
    fit: "Oversized",
    description:
      "A high funnel neck and curved, insulated panels give the Serein its volume. Ribbed cuffs and a cropped hem keep the silhouette close at the edges.",
  },
  {
    id: "brume",
    name: "Brume Hooded Sweatshirt",
    price: 7800,
    category: "Tops",
    colors: ["Slate", "Bone", "Moss", "Clay"],
    fabric: "Fleece",
    fit: "Relaxed",
    description:
      "Heavy brushed fleece with a wide, draped hood. Dropped shoulders and a deep kangaroo pocket make it an easy layer.",
  },
  {
    id: "lande",
    name: "Lande Cargo Trousers",
    price: 9600,
    category: "Bottoms",
    colors: ["Carbon", "Moss", "Bone", "Onyx"],
    fabric: "Twill",
    fit: "Loose",
    description:
      "A wide leg with raised utility pockets and a straight, stacked hem. Cut from structured twill with a little room at the knee.",
  },
  {
    id: "dune",
    name: "Dune Quilted Vest",
    price: 12500,
    category: "Outerwear",
    colors: ["Ivory", "Vermilion", "Onyx", "Moss"],
    fabric: "Nylon",
    fit: "Boxy",
    description:
      "Lightweight sleeveless insulation. A stand collar and angled zip pockets echo the curved baffles of the Serein.",
  },
  {
    id: "rive",
    name: "Rive Jersey T-Shirt",
    price: 4200,
    category: "Tops",
    colors: ["Bone", "Clay", "Ash", "Moss"],
    fabric: "Jersey",
    fit: "Oversized",
    description:
      "A heavyweight cotton jersey tee with a rib-knit neck, dropped shoulders and elbow-length sleeves. Twin rows of stitching finish the hem.",
  },
  {
    id: "anse",
    name: "Anse Joggers",
    price: 6800,
    category: "Bottoms",
    colors: ["Marl", "Onyx", "Bone", "Slate"],
    fabric: "Fleece",
    fit: "Relaxed",
    description:
      "Soft heathered fleece with slanted pockets and a relaxed, wide leg. Extra length gathers over tonal rib-knit cuffs.",
  },
  {
    id: "orme",
    name: "Orme Chore Jacket",
    price: 12900,
    category: "Outerwear",
    colors: ["Olive", "Bone", "Carbon", "Onyx"],
    fabric: "Twill",
    fit: "Straight",
    description:
      "Four topstitched pockets sit flat against a dense cotton twill. Five metal snaps close the front beneath a pointed collar.",
  },
  {
    id: "vol",
    name: "Vol Flight Jacket",
    price: 14800,
    category: "Outerwear",
    colors: ["Midnight", "Slate", "Olive", "Clay"],
    fabric: "Nylon",
    fit: "Cropped",
    description:
      "A short blouson in midnight nylon. A silver zip runs from the gathered waistband to a soft stand collar, with angled welt pockets on either side.",
  },
  {
    id: "roux",
    name: "Roux Mock Neck Sweatshirt",
    price: 7400,
    category: "Tops",
    colors: ["Oxblood", "Slate", "Bone", "Marl"],
    fabric: "Fleece",
    fit: "Relaxed",
    description:
      "Brushed fleece with a high ribbed neckline. The sleeves fall in soft folds over deep cuffs.",
  },
  {
    id: "marin",
    name: "Marin Breton Shirt",
    price: 5100,
    category: "Tops",
    colors: ["Bone", "Ice", "Ash", "Clay"],
    fabric: "Jersey",
    fit: "Straight",
    description:
      "Fine navy stripes cross the body and sleeves of a long cotton jersey shirt. A shallow crew neck and narrow hems keep the edges light.",
  },
  {
    id: "terre",
    name: "Terre Piqué Polo",
    price: 5900,
    category: "Tops",
    colors: ["Espresso", "Bone", "Olive", "Midnight"],
    fabric: "Jersey",
    fit: "Regular",
    description:
      "A finely textured cotton polo with a folded collar, three-button placket and short sleeves. The body falls straight to the hip.",
  },
  {
    id: "nuit",
    name: "Nuit Pocket T-Shirt",
    price: 4600,
    category: "Tops",
    colors: ["Ink", "Ivory", "Oxblood", "Ash"],
    fabric: "Jersey",
    fit: "Boxy",
    description:
      "Washed cotton with a shorter, wider cut. A single patch pocket sits on the left chest above a double-stitched hem.",
  },
  {
    id: "selve",
    name: "Selve Straight Jeans",
    price: 8800,
    category: "Bottoms",
    colors: ["Indigo", "Ink", "Bone", "Ash"],
    fabric: "Twill",
    fit: "Straight",
    description:
      "Mid-blue denim with tobacco topstitching and small metal rivets. A straight leg breaks gently over the shoe.",
  },
  {
    id: "sol",
    name: "Sol Pleated Trousers",
    price: 9200,
    category: "Bottoms",
    colors: ["Sand", "Espresso", "Slate", "Midnight"],
    fabric: "Twill",
    fit: "Wide",
    description:
      "Pressed pleats open below the waistband and run into a wide, clean leg. Cut in a soft sand-coloured twill.",
  },
  {
    id: "piste",
    name: "Piste Track Pants",
    price: 7200,
    category: "Bottoms",
    colors: ["Oxblood", "Midnight", "Ink", "Olive"],
    fabric: "Jersey",
    fit: "Loose",
    description:
      "Two ivory lines run down each outside seam. The loose jersey leg gathers at the shoe and finishes with an open hem.",
  },
  {
    id: "cap",
    name: "Cap Cargo Shorts",
    price: 6400,
    category: "Bottoms",
    colors: ["Graphite", "Sand", "Olive", "Bone"],
    fabric: "Twill",
    fit: "Loose",
    description:
      "Knee-length cotton twill shorts with two raised cargo pockets and a wide leg opening.",
  },
];
export type Design = {
  id: string;
  color: Shade;
  fabric: string;
  pattern: string;
  print?: string;
  x: number;
  y: number;
  scale: number;
  back: boolean;
};
export const find = (id: string) =>
  products.find((p) => p.id === id) ?? products[0];
export const base = (p: Product): Design => ({
  id: p.id,
  color: p.colors[0],
  fabric: p.fabric,
  pattern: p.id === "marin" ? "Stripe" : "Solid",
  x: 0,
  y: 0,
  scale: 34,
  back: false,
});
export const price = (n: number) => "₹" + n.toLocaleString("en-IN");
export type Line = { design: Design; size: string; qty: number };
export type Order = { ref: string; date: string; total: number; units: number };
export type Bag = { cart: Line[]; saved: string[]; orders: Order[] };
export const empty: Bag = { cart: [], saved: [], orders: [] };
export const sum = (lines: Line[]) =>
  lines.reduce((n, l) => n + find(l.design.id).price * l.qty, 0);
export const units = (lines: Line[]) => lines.reduce((n, l) => n + l.qty, 0);
export function addItems(lines: Line[], items: Line[]) {
  const result = lines.slice();
  for (const item of items) {
    const index = result.findIndex(
      (l) =>
        l.size === item.size &&
        JSON.stringify(l.design) === JSON.stringify(item.design),
    );
    if (index < 0) result.push(item);
    else result[index] = { ...item, qty: item.qty + result[index].qty };
  }
  return result;
}
function searchText(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function filterProducts(query: string, category: string) {
  const words = searchText(query).split(/\s+/).filter(Boolean);
  return products.filter((p) => {
    if (category !== "All" && p.category !== category) return false;
    const text = searchText(
      [p.name, p.fabric, p.category, p.fit, ...p.colors].join(" "),
    );
    return words.every((word) => text.includes(word));
  });
}
export function adjust(lines: Line[], index: number, delta: number) {
  return lines
    .map((item, i) => (i === index ? { ...item, qty: item.qty + delta } : item))
    .filter((item) => item.qty > 0);
}
