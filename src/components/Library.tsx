import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Check, Heart, Layers3 } from "lucide-react";
import { preview } from "../engine/compose";
import { scaled, type Photo } from "../editor/photo";
import { freshCrop } from "../crop";
import type { Preset } from "../types";
import { IconButton } from "./Controls";
function Thumb({ photo, p }: { photo: Photo; p: Preset }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (ref.current)
        preview(
          scaled(photo.preview, 180),
          { preset: p, intensity: p.defaultIntensity, crop: freshCrop },
          180,
          ref.current,
        );
    }, 0);
    return () => clearTimeout(timer);
  }, [photo, p]);
  return <canvas ref={ref} />;
}
export function Library({
  presets,
  photo,
  active,
  favorites,
  select,
}: {
  presets: Preset[];
  photo: Photo | null;
  active: string;
  favorites: string[];
  select: (p: Preset) => void;
}) {
  const [filter, setFilter] = useState("All presets"),
    rail = useRef<HTMLDivElement>(null);
  const filtered = presets.filter(
    (p) =>
      filter === "All presets" ||
      (filter === "Favorites" ? favorites.includes(p.id) : p.custom),
  );
  return (
    <section className="library">
      <div className="libheading">
        <Layers3 />
        <h2>Preset library</h2>
        <span className="count">
          {String(filtered.length).padStart(2, "0")}
        </span>
        <div className="tabs">
          {["All presets", "Favorites", "Custom"].map((s) => (
            <button
              aria-pressed={filter === s}
              key={s}
              onClick={() => setFilter(s)}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="arrows">
          {[-1, 1].map((n) => (
            <IconButton
              key={n}
              label={n < 0 ? "Previous presets" : "Next presets"}
              onClick={() =>
                rail.current?.scrollBy({ left: n * 320, behavior: "smooth" })
              }
            >
              {n < 0 ? <ChevronLeft /> : <ChevronRight />}
            </IconButton>
          ))}
        </div>
      </div>
      <div className="rail" ref={rail}>
        {filtered.map((p) => (
          <button
            className={"preset " + (active === p.id ? "selected" : "")}
            key={p.id}
            aria-pressed={active === p.id}
            onClick={() => select(p)}
          >
            <span className="thumbnail">
              {photo && <Thumb photo={photo} p={p} />}
              <span className="frame-no">
                {String(presets.indexOf(p) + 1).padStart(2, "0")}
              </span>
              {active === p.id ? (
                <span className="chosen">
                  <Check size={12} />
                </span>
              ) : favorites.includes(p.id) ? (
                <Heart className="favmark" size={13} />
              ) : null}
            </span>
            <strong>{p.name}</strong>
            <small>{p.category}</small>
          </button>
        ))}
        {!filtered.length && (
          <p>
            {filter === "Favorites"
              ? "Tap the heart beside a preset to save it here."
              : "Save a custom look in Preset tools."}
          </p>
        )}
      </div>
    </section>
  );
}
