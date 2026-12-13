import { useState } from "react";
import { Upload, X, ChevronDown } from "lucide-react";
import { Design, products, base, find } from "@/lib/collection";
export function Picker({
  d,
  set,
  label,
  group,
}: {
  d: Design;
  set: (next: Design) => void;
  label: string;
  group?: "top" | "bottom";
}) {
  const choices = products.filter(
    (p) => !group || (group === "bottom") === (p.category === "Bottoms"),
  );
  return (
    <label className="picker">
      {label}
      <select value={d.id} onChange={(e) => set(base(find(e.target.value)))}>
        {choices.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <ChevronDown />
    </label>
  );
}
export function Choices({
  label,
  options,
  value,
  set,
}: {
  label: string;
  options: string[];
  value: string;
  set: (s: string) => void;
}) {
  return (
    <div className="choices">
      <b>{label}</b>
      <div className="row">
        {options.map((v) => (
          <button
            key={v}
            className="chip"
            aria-pressed={value === v}
            onClick={() => set(v)}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Studio({ d, set }: { d: Design; set: (next: Design) => void }) {
  const [error, warn] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 8000000
    ) {
      warn("Choose a PNG, JPEG or WebP under 8 MB.");
      return;
    }
    try {
      const img = await createImageBitmap(file);
      const c = document.createElement("canvas"),
        ratio = Math.min(1, 512 / Math.max(img.width, img.height));
      c.width = Math.max(1, img.width * ratio);
      c.height = Math.max(1, img.height * ratio);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      img.close();
      set({ ...d, print: c.toDataURL("image/webp", 0.92) });
      warn("");
    } catch {
      warn("Could not read that image. Try another file.");
    }
  }
  async function sample() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 196;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#94182a";
    ctx.fillRect(0, 0, 512, 196);
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "600 86px sans-serif";
    ctx.fillText("ORSENNE", 256, 128);
    c.toBlob((blob) => {
      if (blob) upload(new File([blob], "mark.png", { type: "image/png" }));
    });
  }
  const patch = (fields: Partial<Design>) => set({ ...d, ...fields });
  return (
    <>
      <Choices
        label="Fabric"
        options={[
          ...new Set([find(d.id).fabric, "Nylon", "Twill", "Fleece", "Satin"]),
        ]}
        value={d.fabric}
        set={(fabric) => patch({ fabric })}
      />
      <Choices
        label="Pattern"
        options={["Solid", "Grid", "Stripe", "Dune"]}
        value={d.pattern}
        set={(pattern) => patch({ pattern })}
      />
      <div className="row">
        <label className="action secondary upload">
          <Upload />
          {d.print ? "Replace print" : "Upload logo or print"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {d.print && (
          <button
            className="icon"
            aria-label="Remove print"
            onClick={() => patch({ print: undefined, back: false })}
          >
            <X />
          </button>
        )}
      </div>
      {!d.print && (
        <button className="sample" onClick={sample}>
          Try a sample print
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {d.print && (
        <>
          <Choices
            label="Print side"
            options={["Front", "Back"]}
            value={d.back ? "Back" : "Front"}
            set={(v) => patch({ back: v === "Back" })}
          />
          {(["x", "y", "scale"] as const).map((key, i) => (
            <label className="range" key={key}>
              {["Horizontal", "Vertical", "Scale"][i]}
              <input
                type="range"
                min={i === 2 ? 8 : -65}
                max={i === 2 ? 74 : 65}
                value={d[key]}
                onChange={(e) => patch({ [key]: +e.target.value })}
              />
            </label>
          ))}
        </>
      )}
    </>
  );
}
