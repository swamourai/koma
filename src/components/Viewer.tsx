import { useEffect, useRef, useState } from "react";
import {
  Columns2,
  Eye,
  Maximize2,
  Minimize2,
  Undo2,
  Redo2,
  RotateCcw,
  Image as ImageIcon,
} from "lucide-react";
import type { Edit } from "../types";
import type { Photo } from "../editor/photo";
import { preview } from "../engine/compose";
import { IconButton } from "./Controls";
import { clamp } from "../lut";
import { stocks } from "../presets";
import { layout } from "../crop";
export function Viewer({
  photo,
  edit,
  cropping,
  change,
  undo,
  redo,
  canUndo,
  canRedo,
  reset,
  report,
}: {
  photo: Photo | null;
  edit: Edit;
  cropping: boolean;
  change: (e: Edit, g?: boolean) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  reset: () => void;
  report: (s: string) => void;
}) {
  const main = useRef<HTMLCanvasElement>(null),
    base = useRef<HTMLCanvasElement>(null),
    area = useRef<HTMLDivElement>(null),
    [hold, setHold] = useState(false),
    [split, setSplit] = useState(false),
    [pos, setPos] = useState(50),
    [wide, setWide] = useState(false);
  const drag = useRef<{
    x: number;
    y: number;
    cx: number;
    cy: number;
    moved: boolean;
  } | null>(null);
  const stop = () => {
    setHold(false);
    drag.current = null;
  };
  useEffect(() => {
    window.addEventListener("pointerup", stop);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("blur", stop);
    };
  }, []);
  useEffect(() => {
    if (!wide) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setWide(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [wide]);
  useEffect(() => {
    if (photo && main.current) {
      try {
        preview(photo.preview, edit, 1400, main.current);
      } catch (e) {
        report(String(e));
      }
    }
  }, [photo, edit, report]);
  const crop = edit.crop;
  useEffect(() => {
    if (photo && base.current)
      preview(
        photo.preview,
        { crop, preset: stocks[0], intensity: 0 },
        1400,
        base.current,
      );
  }, [photo, crop]);
  const d = photo
    ? layout(photo.preview.width, photo.preview.height, edit.crop, "preview")
    : null;
  return (
    <section className={"viewer " + (wide ? "expanded" : "")}>
      <div className="viewbar">
        <span className="filename">
          <ImageIcon size={15} />
          {photo?.name ?? "Loading photograph…"}
        </span>
        <div className="view-actions">
          <IconButton label="Undo" disabled={!canUndo} onClick={undo}>
            <Undo2 />
          </IconButton>
          <IconButton label="Redo" disabled={!canRedo} onClick={redo}>
            <Redo2 />
          </IconButton>
          <i />
          <IconButton label="Reset adjustments" onClick={reset}>
            <RotateCcw />
          </IconButton>
          <IconButton
            label={wide ? "Exit expanded view" : "Expand preview"}
            onClick={() => setWide(!wide)}
          >
            {wide ? <Minimize2 /> : <Maximize2 />}
          </IconButton>
        </div>
      </div>
      <div className="mat" ref={area}>
        <div
          className={"image-wrap " + (cropping ? "crop-active" : "")}
          style={{
            aspectRatio: d ? d.width + "/" + d.height : "1.5",
            width: d ? `min(100cqw, ${(100 * d.width) / d.height}cqh)` : "100%",
          }}
          onPointerDown={(e) => {
            if (split && !cropping) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            if (cropping)
              drag.current = {
                x: e.clientX,
                y: e.clientY,
                cx: edit.crop.x,
                cy: edit.crop.y,
                moved: false,
              };
            else if (!split) setHold(true);
          }}
          onPointerMove={(e) => {
            const r = drag.current;
            if (!r || !d) return;
            const rect = e.currentTarget.getBoundingClientRect();
            change(
              {
                ...edit,
                crop: {
                  ...edit.crop,
                  x: clamp(
                    r.cx -
                      (((e.clientX - r.x) / rect.width) * d.cw) /
                        Math.max(1, d.rw - d.cw),
                  ),
                  y: clamp(
                    r.cy -
                      (((e.clientY - r.y) / rect.height) * d.ch) /
                        Math.max(1, d.rh - d.ch),
                  ),
                },
              },
              r.moved,
            );
            r.moved = true;
          }}
          onPointerUp={stop}
          onPointerCancel={stop}
        >
          <canvas ref={main} aria-label="Edited photograph" />
          <canvas
            className="original"
            ref={base}
            aria-label="Original photograph"
            style={{
              visibility: hold || split ? "visible" : "hidden",
              clipPath: split && !hold ? `inset(0 ${100 - pos}% 0 0)` : "none",
            }}
          />
          {split && !hold && (
            <>
              <span className="split-line" style={{ left: pos + "%" }} />
              <input
                aria-label="Comparison position"
                className="split-range"
                type="range"
                min="0"
                max="100"
                value={pos}
                onChange={(e) => setPos(+e.target.value)}
              />
            </>
          )}
          {cropping && <span className="thirds" />}
          {(hold || split) && <small className="before">Original</small>}
        </div>
      </div>
      <div className="viewfoot">
        <span className="dimensions">
          {photo ? `${photo.width} × ${photo.height}` : "—"} <b>PX</b>
        </span>
        <div>
          <button
            className={hold ? "enabled" : ""}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setHold(true);
            }}
            onPointerUp={stop}
            onPointerCancel={stop}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                setHold(true);
              }
            }}
            onKeyUp={stop}
            onBlur={stop}
          >
            <Eye />
            Hold original
          </button>
          <button aria-pressed={split} onClick={() => setSplit(!split)}>
            <Columns2 />
            Split view
          </button>
        </div>
      </div>
    </section>
  );
}
