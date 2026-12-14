"use client";
import { useState, useEffect, useRef, useLayoutEffect } from "react";
import {
  Search,
  Heart,
  UserRound,
  ShoppingBag,
  Sun,
  Moon,
  SlidersHorizontal,
  Scan,
  Maximize,
  Minimize,
  X,
  RotateCcw,
  Layers3,
  Lightbulb,
  Ruler,
  ArrowUpRight,
  Boxes,
} from "lucide-react";
import gsap from "gsap";
import {
  products,
  base,
  find,
  price,
  Design,
  empty,
  Bag,
  Line,
  units,
  addItems,
  filterProducts,
} from "@/lib/collection";
import {
  pad,
  Portrait,
  Logo,
  Swatches,
  Save,
  Card,
  SelectSize,
} from "./Common";
import { Picker, Studio, Choices } from "./Studio";
import Viewer from "./Viewer";
import { Panel, Drawer } from "./Drawer";
import { Campaign, Lookbook, Footer } from "./Campaign";
type Mode = "home" | "shop" | "studio" | "showroom" | "product" | "lookbook";
const links = [
  ["shop", "Shop"],
  ["lookbook", "Lookbook"],
  ["studio", "Atelier"],
  ["showroom", "Fitting room"],
] as const;
const categories = ["All", "Outerwear", "Tops", "Bottoms"];
const path = (m: Mode, id: string) =>
  m === "home"
    ? "/"
    : m === "product"
      ? "/product/" + id + "/"
      : "/?view=" + m + (m === "studio" ? "&item=" + id : "");
const themeKey = "orsenne-theme",
  bagKey = "orsenne-bag-1";
export default function Store({ productId }: { productId?: string }) {
  const [mode, setMode] = useState<Mode>(productId ? "product" : "home");
  const [design, change] = useState<Design>(base(find(productId ?? "")));
  const [bag, setBag] = useState<Bag>(empty),
    [panel, show] = useState<Panel>(""),
    [light, theme] = useState(true);
  const [inspect, view] = useState(false);
  const [lower, setLower] = useState(base(products[2])),
    [legSize, chooseLeg] = useState("M"),
    [pose, setPose] = useState(0);
  const [size, setSize] = useState("M"),
    [full, expand] = useState(false),
    [query, search] = useState(""),
    [category, filter] = useState("All");
  const [reset, recenter] = useState(0),
    [explode, split] = useState(false),
    [lamp, illuminate] = useState(0);
  const [alert, warn] = useState("");
  const p = find(design.id),
    home = mode === "home",
    shop = mode === "shop",
    studio = mode === "studio",
    room = mode === "showroom";
  useEffect(() => {
    if (full)
      document
        .querySelector(".pieces button[aria-pressed=true]")
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [full, p.id]);
  const list = filterProducts(query, category);
  const input = useRef<HTMLInputElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  function update(next: Bag) {
    setBag(next);
    try {
      localStorage.setItem(bagKey, JSON.stringify(next));
    } catch {
      warn("Browser storage is full. Changes will only last until reload.");
    }
  }
  useEffect(() => {
    try {
      setBag(JSON.parse(localStorage.getItem(bagKey) ?? "null") ?? empty);
      theme(localStorage.getItem(themeKey) !== "dark");
    } catch {}
    function sync() {
      const params = new URLSearchParams(location.search),
        v = params.get("view"),
        id = location.pathname.split("/")[2];
      const m =
        links.find(([key]) => key === v)?.[0] ?? (id ? "product" : "home");
      const picked = find(id ?? params.get("item") ?? "");
      const categoryParam = params.get("category") ?? "All";
      filter(m === "shop" && categories.includes(categoryParam) ? categoryParam : "All");
      search(m === "shop" ? params.get("q") ?? "" : "");
      setMode(m);
      view(false);
      change(base(picked));
      expand(m === "studio" && params.get("focus") === "1");
      show("");
      split(false);
      illuminate(0);
    }
    sync();
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.querySelector("dialog[open]"))
        fullscreen(false);
    }
    window.addEventListener("popstate", sync);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("keydown", key);
    };
  }, []);
  useLayoutEffect(() => {
    if (
      !intro.current ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const ctx = gsap.context(() => {
      gsap.from(".reveal", {
        opacity: 0,
        y: 25,
        stagger: 0.067,
        duration: 0.63,
        ease: "power3.out",
        clearProps: "all",
      });
    }, intro);
    return () => ctx.revert();
  }, [mode, design.id]);
  function navigate(next: Mode, d: Design = design) {
    view(false);
    history.pushState({}, "", path(next, d.id));
    document.title =
      (next === "product" ? find(d.id).name + " — " : "") + "ORSENNE";
    window.scrollTo(0, 0);
    if (next === "showroom" && find(d.id).category === "Bottoms") {
      setLower(d);
      d = base(products[0]);
    }
    setMode(next);
    change(d);
    expand(false);
    show("");
    filter("All");
    search("");
    split(false);
    illuminate(0);
    recenter((n) => n + 1);
  }
  function updateFilters(nextQuery: string, nextCategory: string) {
    search(nextQuery);
    filter(nextCategory);
    const url = new URL(location.href);
    if (nextQuery) url.searchParams.set("q", nextQuery);
    else url.searchParams.delete("q");
    if (nextCategory !== "All") url.searchParams.set("category", nextCategory);
    else url.searchParams.delete("category");
    history.replaceState(history.state, "", url);
  }
  function fullscreen(value: boolean) {
    expand(value);
    const url = new URL(location.href);
    if (url.searchParams.get("view") === "studio") {
      if (value) url.searchParams.set("focus", "1");
      else url.searchParams.delete("focus");
      history.replaceState({}, "", url);
    }
  }
  function explore(id: string) {
    navigate("studio", base(find(id)));
    fullscreen(true);
  }
  function select(d: Design) {
    change(d);
    split(false);
    recenter((n) => n + 1);
    if (studio)
      history.replaceState({}, "", path(mode, d.id) + (full ? "&focus=1" : ""));
  }
  function toggle(id: string) {
    update({
      ...bag,
      saved: bag.saved.includes(id)
        ? bag.saved.filter((i) => i !== id)
        : [...bag.saved, id],
    });
  }
  function add(items: Line[]) {
    update({ ...bag, cart: addItems(bag.cart, items) });
    show("Bag");
  }
  const openPiece = (id: string) => navigate("product", base(find(id)));
  const mainActions = {
    shop: () => navigate("shop"),
    lookbook: () => navigate("lookbook"),
    detail: openPiece,
  };
  const nav = (
    <nav>
      {links.map(([key, label]) => (
        <button
          key={key}
          aria-current={key === mode ? "page" : undefined}
          onClick={() => navigate(key)}
        >
          {label}
        </button>
      ))}
    </nav>
  );
  const account = (
    <button
      aria-label="Account"
      className="icon account"
      onClick={() => show("Account")}
    >
      <UserRound />
    </button>
  );
  const themeButton = (
    <button
      className="icon theme"
      aria-label={light ? "Dark mode" : "Light mode"}
      onClick={() => {
        theme(!light);
        try {
          localStorage.setItem(themeKey, light ? "dark" : "light");
        } catch {}
      }}
    >
      {light ? <Moon /> : <Sun />}
    </button>
  );
  const zoom = (
    <button
      className="icon circle"
      aria-label={full ? "Exit fullscreen" : "Fullscreen"}
      title={full ? "Exit fullscreen" : "Fullscreen"}
      onClick={() => {
        window.scrollTo(0, 0);
        fullscreen(!full);
      }}
    >
      {full ? <Minimize /> : <Maximize />}
    </button>
  );
  const save = (
    <Save saved={bag.saved.includes(p.id)} toggle={() => toggle(p.id)} />
  );
  const tools = (
    <div className="tools">
      <button
        className="icon circle"
        aria-label="Reset view"
        title="Reset view"
        onClick={() => {
          recenter((n) => n + 1);
          split(false);
        }}
      >
        <RotateCcw />
      </button>
      {!room && (
        <button
          className="icon circle"
          title="Exploded view"
          aria-label="Exploded view"
          aria-pressed={explode}
          onClick={() => split(!explode)}
        >
          <Layers3 />
        </button>
      )}
      <button
        className="icon circle"
        title="Change lighting"
        aria-label="Change lighting"
        onClick={() => illuminate((lamp + 1) % 3)}
      >
        <Lightbulb />
      </button>
      {!full && zoom}
    </div>
  );
  const swatches = (
    <Swatches
      design={design}
      change={(d) => {
        change(d);
        view(true);
      }}
    />
  );
  const viewer = (
    <Viewer
      key={reset + "-" + design.back}
      design={design}
      explode={explode}
      light={lamp}
      room={room}
      outfit={room ? lower : undefined}
      pose={pose}
    />
  );
  return (
    <div
      className={
        "site " + (light ? "light " : "") + mode + (full ? " full" : "")
      }
      ref={intro}
    >
      <header>
        <div className="navstart">
          <button
            className="icon hamburger"
            aria-label="Open menu"
            onClick={() => show("Menu")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M1 8H23M1 16H23" />
            </svg>
          </button>
          {nav}
        </div>
        <Logo />
        <div className="actions">
          <button
            className="icon"
            aria-label="Search"
            onClick={() => {
              navigate("shop");
              setTimeout(() => input.current?.focus(), 60);
            }}
          >
            <Search />
          </button>
          {account}
          <button
            className="icon"
            aria-label="Wishlist"
            onClick={() => show("Wishlist")}
          >
            <Heart />
            {bag.saved.length > 0 && <i />}
          </button>
          <button
            className="icon cart"
            aria-label={
              "Shopping bag, " +
              units(bag.cart) +
              (units(bag.cart) === 1 ? " item" : " items")
            }
            onClick={() => show("Bag")}
          >
            <ShoppingBag />
            <span>({units(bag.cart)})</span>
          </button>
        </div>
      </header>
      {home ? (
        <Campaign
          explore={explore}
          {...mainActions}
          saved={bag.saved}
          toggle={toggle}
        />
      ) : mode === "lookbook" ? (
        <Lookbook detail={openPiece} />
      ) : shop ? (
        <main className="catalog">
          <p className="kicker">Autumn / Winter 2026</p>
          <h1 className="reveal">
            The <i>collection</i>
          </h1>
          <div className="split filters">
            <div className="row">
              {categories.map((c) => (
                <button
                  key={c}
                  aria-pressed={category === c}
                  onClick={() => updateFilters(query, c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <label className="search">
              <Search />
              <input
                ref={input}
                placeholder="Search collection"
                type="search"
                value={query}
                onChange={(e) => updateFilters(e.target.value, category)}
              />
            </label>
          </div>
          <div className="gridlist">
            {list.map((item) => (
              <Card
                key={item.id}
                p={item}
                saved={bag.saved.includes(item.id)}
                toggle={() => toggle(item.id)}
              />
            ))}
          </div>
          {!list.length && (
            <div className="empty">
              <p>No pieces match your search.</p>
              <button
                onClick={() => updateFilters("", "All")}
              >
                Clear filters
              </button>
            </div>
          )}
        </main>
      ) : (
        <main className="detail">
          <div
            className={
              "productStage " +
              (mode === "product" && !inspect ? "studioPhoto" : "")
            }
          >
            {mode === "product" && !inspect ? (
              <>
                <Portrait id={p.id} />
                {design.color !== p.colors[0] && (
                  <span className="colour-note">Shown in {p.colors[0]}</span>
                )}
              </>
            ) : (
              <>
                {viewer}
                {tools}
                <small className="hint">
                  {room || explode
                    ? "Drag to turn · Pinch or scroll to zoom"
                    : "Pull the edges · Drag centre to turn · Double-tap to zoom"}
                </small>
                <div className="live-note">
                  <span className="touch-label" />
                  <span>{["Studio", "Sunset", "Glacier"][lamp]} light</span>
                </div>
                {full && (
                  <>
                    <div className="stage-brand">
                      <Logo />
                    </div>
                    <div className="stage-exit">{zoom}</div>
                    {!room && (
                      <>
                        <aside className="study" aria-label="Piece details">
                          <div key={p.id} className="study-title">
                            <p className="kicker">
                              Atelier &nbsp; / &nbsp;{" "}
                              {pad(products.indexOf(p) + 1)} —{" "}
                              {pad(products.length)}
                            </p>
                            <h1>{p.name.split(" ")[0]}</h1>
                            <p>
                              {p.name.substring(p.name.indexOf(" ") + 1)}{" "}
                              <span>·</span> {price(p.price)}
                            </p>
                          </div>
                          <p className="cloth-name">
                            {design.fabric} · {design.color}
                          </p>
                          {swatches}
                          <button
                            className="under"
                            onClick={() => fullscreen(false)}
                          >
                            Shop piece <ArrowUpRight />
                          </button>
                        </aside>
                        <div className="pieces" aria-label="Select a garment">
                          {products.map((item) => (
                            <button
                              key={item.id}
                              aria-label={item.name}
                              title={item.name}
                              aria-pressed={item.id === p.id}
                              onClick={() => {
                                if (p.id === item.id) return;
                                if (!studio) navigate("studio", base(item));
                                select(base(item));
                                fullscreen(true);
                              }}
                            >
                              <img
                                src={"/look/" + item.id + "-sm.webp"}
                                alt=""
                              />
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}
                {!room && !explode && (
                  <p className="technique">
                    {["dune", "serein", "vol"].includes(p.id)
                      ? "Slide the zipper"
                      : p.id === "brume"
                        ? "Pull a drawstring"
                        : ["lande", "orme", "nuit", "cap"].includes(p.id)
                          ? "Tap a pocket to inspect"
                          : ["rive", "terre", "marin"].includes(p.id)
                            ? "Lift the hem"
                            : "Stretch a cuff"}
                  </p>
                )}
              </>
            )}
            {mode === "product" && !full && (
              <button
                className="inspect"
                onClick={() => {
                  view(!inspect);
                  split(false);
                  illuminate(0);
                  window.scrollTo(0, 0);
                }}
              >
                <Scan />
                {inspect ? "On model · " + p.colors[0] : "Explore in 3D"}
              </button>
            )}
          </div>
          <section className="details">
            <div className="trail">
              <button onClick={() => navigate("shop")}>Shop</button> /{" "}
              {studio ? "Atelier" : room ? "Fitting room" : p.category}
            </div>
            <div className="split">
              <h1 className="reveal">{room ? "The fitting room" : p.name}</h1>
              {!room && save}
            </div>
            <strong>
              {price(p.price + (room ? find(lower.id).price : 0))}
            </strong>
            {studio || room ? (
              <Picker
                label={room ? "Top" : "Piece"}
                d={design}
                group={room ? "top" : undefined}
                set={select}
              />
            ) : (
              <p className="muted">{p.description}</p>
            )}
            <div className="split">
              <b>Colour · {design.color}</b>
              {swatches}
            </div>
            {studio && <Studio key={design.id} d={design} set={change} />}
            <div className="split">
              <b>{room ? "Top size" : "Size"}</b>
              <button className="row guide" onClick={() => show("Size guide")}>
                <Ruler />
                Size guide
              </button>
            </div>
            <SelectSize value={size} set={setSize} />
            {room && (
              <>
                <Picker
                  d={lower}
                  set={setLower}
                  label="Bottom"
                  group="bottom"
                />
                <div className="split">
                  <b>Colour · {lower.color}</b>
                  <Swatches design={lower} change={setLower} />
                </div>
                <b>Bottom size</b>
                <SelectSize value={legSize} set={chooseLeg} />
                <Choices
                  label="Mannequin"
                  options={["Left", "Centre", "Right"]}
                  value={["Left", "Centre", "Right"][pose + 1]}
                  set={(v) =>
                    setPose(["Left", "Centre", "Right"].indexOf(v) - 1)
                  }
                />
              </>
            )}
            <button
              className="action"
              aria-label={room ? "Add look to bag" : "Add to bag"}
              onClick={() =>
                add([
                  { design, size, qty: 1 },
                  ...(room ? [{ design: lower, size: legSize, qty: 1 }] : []),
                ])
              }
            >
              <ShoppingBag />
              {room ? "Add look to bag" : "Add to bag"}
            </button>
            {studio && (
              <button
                className="secondary action"
                onClick={() => navigate("showroom")}
              >
                <Boxes />
                Try in fitting room
              </button>
            )}
            {!studio && !room && (
              <button
                className="action secondary"
                onClick={() => navigate("studio")}
              >
                <SlidersHorizontal />
                Customise in atelier
              </button>
            )}
          </section>
        </main>
      )}
      {!full && (
        <Footer
          {...mainActions}
          theme={themeButton}
          atelier={() => navigate("studio")}
          room={() => navigate("showroom")}
        />
      )}
      {panel && (
        <Drawer
          key={panel}
          panel={panel}
          show={show}
          bag={bag}
          update={update}
          toggle={toggle}
          bottom={p.category === "Bottoms"}
          nav={
            <>
              {nav}
              <div className="row">
                {account}
                {themeButton}
              </div>
            </>
          }
        />
      )}
      {alert && (
        <button className="notice" onClick={() => warn("")}>
          {alert}
          <X />
        </button>
      )}
    </div>
  );
}
