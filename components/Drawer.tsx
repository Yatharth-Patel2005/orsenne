import { useRef, useEffect, ReactNode } from "react";
import { Minus, Plus, X, Trash2, Check, ShoppingBag } from "lucide-react";
import { Bag, find, price, sum, units, Order, adjust } from "@/lib/collection";
import { Poster } from "./Viewer";
import { Card } from "./Common";
export type Panel =
  | ""
  | "Bag"
  | "Wishlist"
  | "Account"
  | "Demo checkout"
  | "Order complete"
  | "Menu"
  | "Size guide";
type Props = {
  panel: Panel;
  show: (s: Panel) => void;
  bag: Bag;
  update: (b: Bag) => void;
  toggle: (id: string) => void;
  nav: ReactNode;
  bottom: boolean;
};
export function Drawer({
  panel,
  show,
  bag,
  update,
  toggle,
  nav,
  bottom,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  const hosted =
    typeof window !== "undefined" &&
    location.hostname.endsWith(".chatgpt.site");
  const { cart, saved, orders } = bag;
  function quantity(i: number, delta: number) {
    update({ ...bag, cart: adjust(cart, i, delta) });
  }
  function place() {
    if (!cart.length) return;
    const receipt: Order = {
      ref: "OR-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
      date: new Date().toLocaleDateString("en-IN"),
      total: sum(cart),
      units: units(cart),
    };
    update({ ...bag, orders: [receipt, ...orders], cart: [] });
    show("Order complete");
  }
  const shop = (
    <a className="action" href="/?view=shop">
      Explore collection
    </a>
  );
  return (
    <dialog
      ref={ref}
      onCancel={() => show("")}
      onClick={(e) => {
        if (e.target === ref.current) show("");
      }}
    >
      <div className="drawer">
        <div className="split">
          <h2>{panel}</h2>
          <button className="icon" aria-label="Close" onClick={() => show("")}>
            <X />
          </button>
        </div>
        {panel === "Menu" && nav}
        {panel === "Account" && (
          <>
            <p className="muted">
              {hosted
                ? "Sign in with ChatGPT to access the private store. "
                : "Guest preview. "}
              Your bag, wishlist and demo orders are saved in this browser.
            </p>
            {hosted && (
              <div className="row">
                <a
                  className="action"
                  target="_top"
                  href="/signin-with-chatgpt?return_to=/"
                >
                  Sign in
                </a>
                <a
                  className="secondary action"
                  target="_top"
                  href="/signout-with-chatgpt?return_to=/"
                >
                  Sign out
                </a>
              </div>
            )}
            <h3>Demo orders</h3>
            {!orders.length && <p>No orders yet.</p>}
            {orders.map((o) => (
              <div key={o.ref} className="split">
                <div>
                  {o.ref}
                  <br />
                  <small>
                    {o.date} · {o.units} {o.units === 1 ? "item" : "items"}
                  </small>
                </div>
                {price(o.total)}
              </div>
            ))}
          </>
        )}
        {panel === "Wishlist" &&
          (saved.length ? (
            <div className="wishgrid">
              {saved.map((id) => (
                <Card key={id} p={find(id)} saved toggle={() => toggle(id)} />
              ))}
            </div>
          ) : (
            <>
              <p>Your wishlist is empty.</p>
              {shop}
            </>
          ))}
        {(panel === "Bag" || panel === "Demo checkout") &&
          (cart.length ? (
            <>
              {cart.map(({ design: d, size, qty }, i) => (
                <div className="line" key={i}>
                  <Poster design={d} small />
                  <div>
                    <b>{find(d.id).name}</b>
                    <small>
                      {size} · {d.color} · {d.fabric} · {d.pattern}
                      {d.print
                        ? " · Custom " + (d.back ? "back" : "front") + " print"
                        : ""}
                    </small>
                    {panel === "Bag" ? (
                      <div className="row quantity">
                        <button
                          aria-label="Decrease quantity"
                          onClick={() => quantity(i, -1)}
                        >
                          <Minus />
                        </button>
                        {qty}
                        <button
                          aria-label="Increase quantity"
                          onClick={() => quantity(i, 1)}
                        >
                          <Plus />
                        </button>
                        <button
                          aria-label="Remove item"
                          onClick={() => quantity(i, -qty)}
                        >
                          <Trash2 />
                        </button>
                      </div>
                    ) : (
                      <small>Qty {qty}</small>
                    )}
                  </div>
                  <span>{price(find(d.id).price * qty)}</span>
                </div>
              ))}
              <div className="split total">
                <b>Subtotal</b>
                <b>{price(sum(cart))}</b>
              </div>
              {panel === "Bag" ? (
                <button
                  className="action"
                  onClick={() => show("Demo checkout")}
                >
                  <ShoppingBag />
                  Checkout
                </button>
              ) : (
                <>
                  <p>
                    Free standard delivery · Demo only. No payment will be
                    collected or items shipped.
                  </p>
                  <button className="action" onClick={place}>
                    Place demo order
                  </button>
                  <button onClick={() => show("Bag")}>Edit bag</button>
                </>
              )}
            </>
          ) : (
            <>
              <p>Your shopping bag is empty.</p>
              {shop}
            </>
          ))}
        {panel === "Order complete" && orders[0] && (
          <>
            <Check size={48} color="#921d29" />
            <p>
              Demo order {orders[0].ref} confirmed for {price(orders[0].total)}.
              No payment taken.
            </p>
            {shop}
          </>
        )}
        {panel === "Size guide" && (
          <>
            <p>
              Body measurements in centimetres. Measure around your{" "}
              {bottom ? "natural waist" : "chest at the fullest point"}.
            </p>
            {["XS", "S", "M", "L", "XL", "XXL"].map((s, i) => (
              <div className="split" key={s}>
                <b>{s}</b>
                {(bottom ? 64 : 80) + i * 6} – {(bottom ? 70 : 86) + i * 6} cm
              </div>
            ))}
          </>
        )}
      </div>
    </dialog>
  );
}
