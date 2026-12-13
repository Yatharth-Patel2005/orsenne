import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ChevronLeft, ChevronRight, Plus, Rotate3D } from "lucide-react";
import { Card, pad, Logo } from "./Common";
import { find, price } from "@/lib/collection";
export const campaign = [
  {
    image: "still",
    first: "Still",
    second: "Motion",
    id: "serein",
    alt: "Wind across the high collar of the vermilion Serein jacket",
    note: "A field of grey. A single red shape. Broad channels of down hold the jacket away from the body, while the high collar frames the face.",
  },
  {
    image: "armour",
    first: "Soft",
    second: "Armour",
    id: "dune",
    alt: "Ivory quilted vest worn against a glacial lake",
    note: "Light catches the raised seams of the ivory Dune. A sleeveless cut leaves room for a heavy knit underneath.",
  },
  {
    image: "tide",
    first: "Low",
    second: "Tide",
    id: "brume",
    alt: "A charcoal hooded sweatshirt at the water’s edge",
    note: "A low shoulder and a deep hood give weight to the Brume. Washed charcoal softens at the folds, picking up the grey of the shore.",
  },
];
type Actions = {
  shop: () => void;
  detail: (id: string) => void;
  lookbook: () => void;
};
export function Campaign({
  shop,
  detail,
  lookbook,
  saved,
  explore,
  toggle,
}: Actions & {
  explore: (id: string) => void;
  saved: string[];
  toggle: (id: string) => void;
}) {
  const [index, go] = useState(0);
  const current = campaign[index];
  const start = useRef<number | null>(null);
  const banner = useRef<HTMLElement>(null);
  function step(dir: number) {
    go((i) => (i + dir + campaign.length) % campaign.length);
  }
  useLayoutEffect(() => {
    if (
      !banner.current ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const ctx = gsap.context(() => {
      gsap.from(".campaignCopy > *", {
        y: 12,
        opacity: 0.82,
        duration: 0.85,
        ease: "power3.out",
        stagger: 0.08,
        clearProps: "all",
      });
      gsap.from(".shot.active img", {
        scale: 1.045,
        duration: 2.1,
        ease: "power2.out",
        clearProps: "transform",
      });
    }, banner);
    return () => ctx.revert();
  }, [index]);
  return (
    <main>
      <section
        className="campaign"
        aria-label="Autumn Winter campaign"
        ref={banner}
        onTouchStart={(e) => {
          start.current = e.touches.length === 1 ? e.touches[0].clientX : null;
        }}
        onTouchEnd={(e) => {
          if (start.current !== null) {
            const dx = e.changedTouches[0].clientX - start.current;
            if (Math.abs(dx) > 65) step(dx < 0 ? 1 : -1);
            start.current = null;
          }
        }}
      >
        {campaign.map((look, i) => (
          <div
            key={look.image}
            aria-hidden={i !== index}
            className={"shot " + (i === index ? "active " : "") + look.image}
          >
            <img
              alt={look.alt}
              draggable={false}
              fetchPriority={i === 0 ? "high" : "low"}
              src={"/editorial/" + look.image + ".webp"}
            />
          </div>
        ))}
        <div className="campaignCopy" aria-live="polite">
          <p className="kicker">Autumn / Winter 2026</p>
          <h1>
            {current.first} <i>{current.second}</i>
          </h1>
          <div className="campaignActions">
            <button className="shop-cta" onClick={shop}>
              Shop collection
            </button>
            <button className="explore" onClick={() => explore(current.id)}>
              <Rotate3D />
              Explore in 3D
            </button>
          </div>
        </div>
        <div className="slidebar">
          <div className="slideNav">
            <button aria-label="Previous look" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
            <div className="progress">
              {pad(index + 1)}
              <span>
                <i style={{ transform: "translateX(" + 100 * index + "%)" }} />
              </span>
              {pad(campaign.length)}
            </div>
            <button aria-label="Next look" onClick={() => step(1)}>
              <ChevronRight />
            </button>
          </div>
          <button className="shopLook" onClick={() => detail(current.id)}>
            <span>
              <Plus />
            </span>
            Shop the look
          </button>
        </div>
      </section>
      <section className="selection">
        <div className="split">
          <h2>
            Selected <i>pieces</i>
          </h2>
          <button className="under" onClick={shop}>
            Shop all
          </button>
        </div>
        <div className="gridlist">
          {campaign.map((item) => (
            <Card
              key={item.id}
              p={find(item.id)}
              saved={saved.includes(item.id)}
              toggle={() => toggle(item.id)}
            />
          ))}
        </div>
      </section>
      <section className="story">
        <div className="storyPhoto">
          <img
            alt={campaign[2].alt}
            src="/editorial/tide.webp"
            loading="lazy"
          />
        </div>
        <div>
          <img className="seal" src="/icon.svg" alt="" />
          <p className="kicker">The seasonal journal</p>
          <h2>
            Cut for the <i>elements.</i>
          </h2>
          <button className="under" onClick={lookbook}>
            View the lookbook
          </button>
        </div>
      </section>
    </main>
  );
}
export function Lookbook({ detail }: { detail: Actions["detail"] }) {
  return (
    <main className="book">
      <div className="bookTitle">
        <p className="kicker">Autumn / Winter 2026</p>
        <h1>
          The <i>lookbook</i>
        </h1>
      </div>
      {campaign.map((look) => (
        <article key={look.id}>
          <button
            aria-label={"View " + find(look.id).name}
            onClick={() => detail(look.id)}
            className="print"
          >
            <img alt={look.alt} src={"/editorial/" + look.image + ".webp"} />
          </button>
          <div>
            <h2>
              {look.first} <i>{look.second}</i>
            </h2>
            <p>{look.note}</p>
            <button className="under" onClick={() => detail(look.id)}>
              {find(look.id).name} · {price(find(look.id).price)}
            </button>
          </div>
        </article>
      ))}
    </main>
  );
}
export function Footer({
  shop,
  lookbook,
  atelier,
  room,
  theme,
}: {
  shop: () => void;
  lookbook: () => void;
  atelier: () => void;
  room: () => void;
  theme: React.ReactNode;
}) {
  return (
    <footer>
      <div className="split">
        <p className="kicker">Cut for the elements.</p>
        {theme}
      </div>
      <div className="footlinks">
        <button onClick={shop}>Shop</button>
        <button onClick={lookbook}>Lookbook</button>
        <button onClick={atelier}>Atelier</button>
        <button onClick={room}>Fitting room</button>
      </div>
      <Logo />
      <div className="split">
        <small>© ORSENNE 2026</small>
        <small>India · INR ₹</small>
      </div>
    </footer>
  );
}
