import dynamic from "next/dynamic";
import { Component, ReactNode, useState, useEffect, useCallback } from "react";
import { Design, shades, find } from "@/lib/collection";
const Software = dynamic(() => import("./Software"), { ssr: false });
const Scene = dynamic(() => import("./Scene"), { ssr: false });
class SafeCanvas extends Component<
  { children: ReactNode; fail: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export type View = {
  design: Design;
  explode?: boolean;
  light?: number;
  outfit?: Design;
  room?: boolean;
  reset?: number;
  pose?: number;
};
export type SceneProps = View & { onLoad: () => void; onFail: () => void };
let support: boolean | undefined;
export function Poster({
  design,
  small = false,
}: {
  design: Design;
  small?: boolean;
}) {
  const tint = design.color !== find(design.id).colors[0];
  const url = "/look/" + design.id + (small ? "-sm" : "") + ".webp";
  return (
    <div
      className="poster"
      style={
        tint
          ? {
              maskImage: "url(" + url + ")",
              backgroundColor: shades[design.color],
            }
          : {}
      }
    >
      <img
        alt={find(design.id).name}
        src={url}
        style={tint ? { mixBlendMode: "luminosity", opacity: 0.69 } : {}}
      />
    </div>
  );
}
export default function Viewer(props: View) {
  const [enabled, set] = useState<boolean>(),
    [loaded, load] = useState("");
  useEffect(() => {
    support ??= !!document.createElement("canvas").getContext("webgl2");
    set(support);
  }, []);
  const [flat, flatMode] = useState(false);
  const [dirty, engage] = useState(false);
  const softwareReady = useCallback(() => engage(true), []);
  const still = useCallback(() => flatMode(true), []);
  const key = props.design.id + (props.outfit?.id ?? "");
  const onLoad = useCallback(() => load(key), [key]);
  const fail = useCallback(() => set(false), []);
  const visible = enabled && loaded === key;
  return (
    <div className="viewer">
      {!visible && (!dirty || flat) && (
        <div className={"loading " + (props.outfit ? "pair" : "")}>
          <Poster design={props.design} />
          {props.outfit && <Poster design={props.outfit} />}
        </div>
      )}
      {enabled && (
        <div className="gl" style={{ opacity: visible ? 1 : 0 }}>
          <SafeCanvas fail={fail}>
            <Scene {...props} onLoad={onLoad} onFail={fail} />
          </SafeCanvas>
        </div>
      )}
      {enabled === false && !flat && (
        <SafeCanvas fail={still}>
          <Software {...props} onLoad={softwareReady} onFail={still} />
        </SafeCanvas>
      )}
      {flat && <small className="fallback">2D preview</small>}
    </div>
  );
}
