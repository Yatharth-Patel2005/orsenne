import { Heart } from "lucide-react";
import { Design, find, shades, Product, price, base } from "@/lib/collection";
import { Poster } from "./Viewer";
export const pad = (n: number) => String(n).padStart(2, "0");
export function Logo() {
  const e = "M0 1H34V8H8.3V16.6H31.4V23.3H8.3V33H34V40H0Z";
  const n = "M0 1H8.7L30.7 27.8V1H38.7V40H30.7L8 12.5V40H0Z";
  return (
    <a className="brand" href="/" aria-label="Orsenne home">
      <svg
        role="img"
        aria-label="ORSENNE"
        viewBox="0 0 286 41"
        fill="currentColor"
      >
        <path
          fillRule="evenodd"
          d="M21.6 0C34.8 0 43.2 8.5 43.2 20.5S34.8 41 21.6 41 0 32.5 0 20.5 8.4 0 21.6 0ZM21.6 7C13.5 7 8.8 12.3 8.8 20.5S13.5 34 21.6 34 34.4 28.7 34.4 20.5 29.7 7 21.6 7Z"
        />
        <path
          fillRule="evenodd"
          d="M47 1H68Q83 1 83 13.7Q83 22.6 74.3 25.2L84.8 40H74.9L65.4 26.1H55.5V40H47ZM55.5 8V19.4H67.1Q74.3 19.4 74.3 13.7T67.1 8Z"
        />
        <path d="M86 27.2H94.5Q95 34.4 105 34.4Q114.3 34.4 114.3 29.6C114.3 20.8 87 28.5 87 12.1Q87 0 104 0Q121 0 122 12.6H113.6Q113 6.6 103.8 6.6Q95.6 6.6 95.6 11.4C95.6 19.6 123 12.4 123 28.6Q123 41 104.7 41Q86.9 41 86 27.2Z" />
        <path d={e} transform="translate(127)" />
        <path d={n} transform="translate(165)" />
        <path d={n} transform="translate(208.5)" />
        <path d={e} transform="translate(252)" />
      </svg>
    </a>
  );
}
export function Portrait({ id }: { id: string }) {
  const sheets = {
    studio: ["serein", "brume", "dune", "lande", "rive", "anse"],
    layers: ["orme", "vol", "roux", "marin", "terre", "nuit"],
    lines: ["selve", "sol", "piste", "cap"],
  };
  const [sheet, ids] = Object.entries(sheets).find(([, ids]) =>
    ids.includes(id),
  )!;
  const i = ids.indexOf(id),
    columns = ids.length / 2;
  return (
    <div
      role="img"
      aria-label={find(id).name + " on model"}
      className="portrait"
      style={{
        backgroundImage: "url(/editorial/" + sheet + ".webp)",
        backgroundSize: columns === 2 ? "200.8% 200.7%" : "301% 200.7%",
        backgroundPosition:
          (i % columns) * (100 / (columns - 1)) +
          "% " +
          (i < columns ? "0" : "100") +
          "%",
      }}
    />
  );
}
export function Swatches({
  design,
  change,
}: {
  design: Design;
  change: (d: Design) => void;
}) {
  return (
    <div className="swatches">
      {find(design.id).colors.map((c) => (
        <button
          key={c}
          title={c}
          aria-label={c}
          aria-pressed={design.color === c}
          onClick={() => change({ ...design, color: c })}
        >
          <i style={{ background: shades[c] }} />
        </button>
      ))}
    </div>
  );
}
export function Save({
  saved,
  toggle,
}: {
  saved: boolean;
  toggle: () => void;
}) {
  return (
    <button
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      className={"heart icon " + (saved ? "saved" : "")}
      onClick={toggle}
    >
      <Heart fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
export function Card({
  p,
  saved,
  toggle,
}: {
  p: Product;
  saved: boolean;
  toggle: () => void;
}) {
  return (
    <article className="card">
      <a href={"/product/" + p.id + "/"}>
        <div className="cardpic">
          <Portrait id={p.id} />
          <Poster design={base(p)} />
        </div>
        <div className="flex justify-between gap-2 flex-wrap">
          <b>{p.name}</b>
          <span>{price(p.price)}</span>
        </div>
        <small>
          {p.colors[0]} · {p.colors.length} colours
        </small>
      </a>
      <Save saved={saved} toggle={toggle} />
    </article>
  );
}
export function SelectSize({
  value,
  set,
}: {
  value: string;
  set: (v: string) => void;
}) {
  return (
    <div className="sizes">
      {["XS", "S", "M", "L", "XL", "XXL"].map((s) => (
        <button key={s} aria-pressed={s === value} onClick={() => set(s)}>
          {s}
        </button>
      ))}
    </div>
  );
}
