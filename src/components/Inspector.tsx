import { useState } from "react";
import {
  Aperture,
  ChevronDown,
  ChevronRight,
  Crop as CropIcon,
  Heart,
  RotateCw,
  SlidersHorizontal,
  BookmarkPlus,
  Copy,
  FileUp,
  Download,
  Pencil,
  Trash2,
} from "lucide-react";
import { Slider, IconButton } from "./Controls";
import type { Edit, Grade, Preset, Crop } from "../types";
import { ratios } from "../crop";
import { curve } from "../engine/color";
type Props = {
  edit: Edit;
  change: (e: Edit, g?: boolean) => void;
  favorite: boolean;
  toggle: () => void;
  cropOpen: boolean;
  setCrop: (b: boolean) => void;
  actions: (a: string) => void;
  index: number;
};
export function Inspector({
  edit,
  change,
  favorite,
  toggle,
  cropOpen,
  setCrop,
  actions,
  index,
}: Props) {
  const [advanced, setAdvanced] = useState(false),
    [section, setSection] = useState("Light"),
    [channel, setChannel] = useState<"rgb" | "red" | "green" | "blue">("rgb"),
    [band, setBand] = useState(0),
    [tone, setTone] = useState<"shadows" | "midtones" | "highlights">(
      "shadows",
    ),
    [manage, setManage] = useState(false);
  const p = edit.preset,
    c = edit.crop;
  const update = (patch: Partial<Preset>, g = false) =>
    change({ ...edit, preset: { ...p, ...patch } }, g);
  const crop = (patch: Partial<Crop>, g = false) =>
    change({ ...edit, crop: { ...c, ...patch } }, g);
  const grade = (k: keyof Grade) => (
    <Slider
      key={k}
      label={k[0].toUpperCase() + k.slice(1)}
      value={p.grade[k]}
      min={k === "exposure" ? -4 : k === "fade" ? 0 : -100}
      max={k === "exposure" ? 4 : 100}
      step={k === "exposure" ? 0.05 : 1}
      update={(v, g) => update({ grade: { ...p.grade, [k]: v } }, g)}
    />
  );
  return (
    <aside>
      <div className="inspector-heading">
        <SlidersHorizontal size={16} /> <h2>Inspector</h2>
      </div>
      <div className="profile">
        <div className="preset-kicker">
          <span className="accent-square" /> ACTIVE PRESET{" "}
          <span className="stock-index">
            {index > 0 ? String(index).padStart(2, "0") : "C"} /{" "}
            {p.custom ? "CUSTOM" : "FILM"}
          </span>
        </div>
        <div className="profile-title">
          <h3>{p.name}</h3>
          <IconButton
            label="Favorite preset"
            aria-pressed={favorite}
            onClick={toggle}
          >
            <Heart size={18} fill={favorite ? "currentColor" : "none"} />
          </IconButton>
        </div>
        <div className="category">{p.category}</div>
        <p>{p.description}</p>
        <Slider
          label="Intensity"
          value={edit.intensity}
          unit="%"
          update={(v, g) => change({ ...edit, intensity: v }, g)}
        />
      </div>
      <button
        className="row"
        onClick={() => setAdvanced(!advanced)}
        aria-expanded={advanced}
      >
        <SlidersHorizontal />
        Adjustments{advanced ? <ChevronDown /> : <ChevronRight />}
      </button>
      {advanced && (
        <div className="settings">
          <select
            aria-label="Adjustment group"
            value={section}
            onChange={(e) => setSection(e.target.value)}
          >
            {[
              "Light",
              "Color",
              "Film effects",
              "Tone curves",
              "Selective color",
              "Color grading",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          {section === "Light" &&
            (
              [
                "exposure",
                "brightness",
                "contrast",
                "highlights",
                "shadows",
                "whites",
                "blacks",
              ] as const
            ).map(grade)}
          {section === "Color" &&
            (
              ["temperature", "tint", "saturation", "vibrance", "fade"] as const
            ).map(grade)}
          {section === "Film effects" &&
            (Object.keys(p.film) as (keyof Preset["film"])[]).map((k) => (
              <Slider
                key={k}
                label={k}
                value={p.film[k]}
                update={(v, g) => update({ film: { ...p.film, [k]: v } }, g)}
              />
            ))}
          {section === "Tone curves" && (
            <>
              <select
                aria-label="Curve channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as typeof channel)}
              >
                {Object.keys(p.curves).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              {[0.25, 0.5, 0.75].map((x) => (
                <Slider
                  key={x}
                  label={x * 100 + "% input"}
                  value={Math.round(100 * curve(p.curves[channel], x))}
                  update={(v, g) =>
                    update(
                      {
                        curves: {
                          ...p.curves,
                          [channel]: [
                            ...p.curves[channel].filter((pt) => pt[0] !== x),
                            [x, v / 100],
                          ].sort((a, b) => a[0] - b[0]),
                        },
                      },
                      g,
                    )
                  }
                />
              ))}
            </>
          )}
          {section === "Selective color" && (
            <>
              <select
                aria-label="Color band"
                value={band}
                onChange={(e) => setBand(+e.target.value)}
              >
                {["Red", "Yellow", "Green", "Cyan", "Blue", "Magenta"].map(
                  (k, i) => (
                    <option value={i} key={k}>
                      {k}
                    </option>
                  ),
                )}
              </select>
              {["Hue", "Saturation", "Luminance"].map((k, i) => (
                <Slider
                  key={k}
                  label={k}
                  min={-100}
                  value={p.hsl[band][i]}
                  update={(v, g) => {
                    const hsl = structuredClone(p.hsl);
                    hsl[band][i] = v;
                    update({ hsl }, g);
                  }}
                />
              ))}
            </>
          )}
          {section === "Color grading" && (
            <>
              <select
                aria-label="Tonal range"
                value={tone}
                onChange={(e) => setTone(e.target.value as typeof tone)}
              >
                {Object.keys(p.tones).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              {["Red", "Green", "Blue"].map((k, i) => (
                <Slider
                  key={k}
                  label={k}
                  min={-100}
                  value={p.tones[tone][i]}
                  update={(v, g) => {
                    const tones = structuredClone(p.tones);
                    tones[tone][i] = v;
                    update({ tones }, g);
                  }}
                />
              ))}
            </>
          )}
        </div>
      )}
      <button
        className="row"
        onClick={() => setCrop(!cropOpen)}
        aria-expanded={cropOpen}
      >
        <CropIcon />
        Crop & frame{cropOpen ? <ChevronDown /> : <ChevronRight />}
      </button>
      {cropOpen && (
        <div className="settings">
          <label>
            Aspect ratio
            <select
              value={c.ratio}
              onChange={(e) => crop({ ratio: e.target.value })}
            >
              {ratios.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <button onClick={() => crop({ turn: (c.turn + 1) % 4 })}>
            <RotateCw />
            Rotate 90°
          </button>
          <Slider
            label="Crop zoom"
            value={c.zoom}
            min={1}
            max={4}
            step={0.05}
            update={(v, g) => crop({ zoom: v }, g)}
          />
          {(["x", "y"] as const).map((k, i) => (
            <Slider
              key={k}
              label={i ? "Vertical position" : "Horizontal position"}
              value={Math.round(100 * c[k])}
              update={(v, g) => crop({ [k]: v / 100 }, g)}
            />
          ))}
          <label>
            Border color
            <select
              value={c.color}
              onChange={(e) => crop({ color: e.target.value })}
            >
              <option value="#ffffff">White</option>
              <option value="#000000">Black</option>
            </select>
          </label>
          <Slider
            label="Border size"
            value={c.border}
            max={20}
            unit="%"
            update={(v, g) => crop({ border: v }, g)}
          />
        </div>
      )}
      <button
        className="row"
        aria-expanded={manage}
        onClick={() => setManage(!manage)}
      >
        <Aperture />
        Preset tools{manage ? <ChevronDown /> : <ChevronRight />}
      </button>
      {manage && (
        <div className="settings tools">
          {[
            ["Save as custom preset", BookmarkPlus],
            ["Duplicate preset", Copy],
            ["Import JSON or LUT", FileUp],
            ["Export preset JSON", Download],
            ...(p.custom
              ? [
                  ["Rename preset", Pencil],
                  ["Delete preset", Trash2],
                ]
              : []),
          ].map(([label, Icon]) => {
            const Glyph = Icon as typeof Copy;
            return (
              <button
                key={String(label)}
                onClick={() => actions(String(label))}
              >
                <Glyph />
                {String(label)}
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
}
