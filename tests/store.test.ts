import test from "node:test";
import assert from "node:assert/strict";
import {
  products,
  base,
  addItems,
  adjust,
  price,
  sum,
  units,
  filterProducts,
} from "../lib/collection";
test("catalogue matches names, fabric and colour within selected category", () => {
  assert.deepEqual(
    filterProducts("  VEST ", "Outerwear").map((p) => p.id),
    ["dune"],
  );
  assert.equal(filterProducts("Twill", "Tops").length, 0);
  assert.equal(filterProducts("moss", "All").length, 4);
  assert.equal(filterProducts("", "All").length, products.length);
});
test("search combines attributes in any order and accepts unaccented names", () => {
  const ids = (query: string, category = "All") =>
    filterProducts(query, category).map((product) => product.id);
  assert.deepEqual(ids("  ONYX   jacket  serein "), ["serein"]);
  assert.deepEqual(ids("pique polo"), ["terre"]);
  assert.deepEqual(ids("polo piqué", "Outerwear"), []);
  assert.deepEqual(ids("   ", "Tops"), ids("", "Tops"));
});
test("bag combines exact variants and keeps distinct colours, sizes and print placements", () => {
  const item = { design: base(products[0]), qty: 1, size: "M" };
  const items = [
    item,
    { ...item, size: "XL" },
    { ...item, design: { ...item.design, color: "Clay" as const } },
    ...[true, false].map((back) => ({
      ...item,
      design: { ...item.design, print: "logo", back },
    })),
  ];
  const cart = addItems([item], items);
  assert.equal(cart.length, 5);
  assert.equal(units(cart), 6);
  assert.equal(sum(cart), 18500 * 6);
  assert.equal(item.qty, 1);
  assert.equal(adjust(cart, 0, -1)[0].qty, 1);
  assert.equal(adjust(cart, 0, -2).length, 4);
  assert.deepEqual(JSON.parse(JSON.stringify(cart)), cart);
});
test("outfit contains two distinct lines with independent sizes and INR total", () => {
  const look = addItems(
    [],
    [products[1], products[5]].map((p, i) => ({
      design: base(p),
      qty: 1,
      size: i ? "S" : "XL",
    })),
  );
  assert.equal(price(sum(look)), "₹14,600");
  assert.deepEqual(
    look.map((i) => i.size),
    ["XL", "S"],
  );
});
test("16 unique products are selectable across the three categories", () => {
  assert.equal(products.length, 16);
  assert.equal(new Set(products.map((p) => p.id)).size, 16);
  assert.deepEqual(
    ["Outerwear", "Tops", "Bottoms"].map((c) => filterProducts("", c).length),
    [4, 6, 6],
  );
  assert.equal(base(products.find((p) => p.id === "marin")!).pattern, "Stripe");
  assert.equal(filterProducts("track pants", "Bottoms")[0].id, "piste");
});
