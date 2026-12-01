import { useCallback, useEffect, useRef, useState } from "react";
import {
  Upload,
  Download,
  X,
  Film,
  LockKeyhole,
  Check,
  Plus,
} from "lucide-react";
import { stocks, neutral } from "./presets";
import { freshCrop, layout } from "./crop";
import type { Edit, Preset } from "./types";
import { useHistory } from "./hooks/useHistory";
import { openPhoto, type Photo } from "./editor/photo";
import { exportPhoto, download, type Options } from "./export";
import { Library } from "./components/Library";
import { Inspector } from "./components/Inspector";
import { Viewer } from "./components/Viewer";
import { IconButton, Slider } from "./components/Controls";
import { read, save, updateList } from "./storage";
import { importPreset } from "./presets/validate";
import { parseCube } from "./lut";
import { zipSync } from "fflate";
const initial: Edit = { preset: stocks[0], intensity: 100, crop: freshCrop };
const supportsWebp = document
  .createElement("canvas")
  .toDataURL("image/webp")
  .startsWith("data:image/webp");
const defaults: Options = { format: "jpeg", size: "original", quality: 98 };
export default function App() {
  const history = useHistory(initial),
    edit = history.value;
  const [photo, setPhoto] = useState<Photo | null>(null),
    [custom, setCustom] = useState<Preset[]>([]),
    [favorites, setFavorites] = useState<string[]>([]),
    [cropOpen, setCrop] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [modal, setModal] = useState(""),
    [name, setName] = useState(""),
    [opts, setOpts] = useState(defaults),
    [batch, setBatch] = useState<File[]>([]),
    [progress, setProgress] = useState<number | null>(null),
    [over, setOver] = useState(false);
  const imageFile = useRef<HTMLInputElement>(null),
    lutFile = useRef<HTMLInputElement>(null),
    batchFile = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    seq = useRef(0),
    exportLock = useRef(false);
  const presets = [...stocks, ...custom],
    p = edit.preset;
  const report = useCallback((s: string) => setError(s), []);
  const load = useCallback(
    async (blob: Blob, label: string) => {
      const ticket = ++seq.current;
      try {
        const img = await openPhoto(blob, label);
        if (ticket === seq.current) {
          setPhoto(img);
          setError("");
          history.reset(initial);
          setCrop(false);
        }
      } catch (e) {
        if (ticket === seq.current) report((e as Error).message);
      }
    },
    [report, history.reset],
  );
  useEffect(() => {
    let active = true;
    fetch(import.meta.env.BASE_URL + "tokyo.webp")
      .then((r) => r.blob())
      .then((b) => {
        if (active && seq.current === 0) void load(b, "Shinjuku at dusk.webp");
      })
      .catch(() => report("Import a photograph to begin."));
    Promise.all([
      read<Preset[]>("custom"),
      read<string[]>("favorites"),
      read<Options>("export"),
    ])
      .then(([c, f, o]) => {
        if (active) {
          setCustom(c ?? []);
          setFavorites(f ?? []);
          setOpts(o ?? defaults);
        }
      })
      .catch(() =>
        report("Local preset storage is unavailable in this browser session."),
      );
    return () => {
      active = false;
    };
  }, []);
  function updateOptions(next: Options) {
    setOpts(next);
    void save("export", next).catch(() =>
      report("Export preferences could not be saved on this device."),
    );
  }
  async function changeFavorites(edit: (list: string[]) => string[]) {
    try {
      setFavorites(await updateList("favorites", edit));
    } catch {
      report("Favorites could not be saved on this device.");
    }
  }
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.items ?? [])
        .find((i) => i.type.startsWith("image/"))
        ?.getAsFile();
      if (file && !modal) void load(file, file.name || "Clipboard image");
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [load, modal]);
  useEffect(() => {
    if (modal && !dialog.current?.open) dialog.current?.showModal();
    else if (!modal) dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);
  const select = (next: Preset) =>
    history.change({ ...edit, preset: next, intensity: next.defaultIntensity });
  const add = async (next: Preset) => {
    try {
      setCustom(await updateList<Preset>("custom", (s) => [...s, next]));
      select(next);
      setNotice("Preset saved");
    } catch {
      report(
        "Preset could not be saved on this device. Export its JSON to keep a copy.",
      );
    }
  };
  function actions(a: string) {
    if (a === "Import JSON or LUT") {
      lutFile.current?.click();
      return;
    }
    if (a === "Export preset JSON") {
      download(
        new Blob(
          [JSON.stringify({ ...p, defaultIntensity: edit.intensity }, null, 2)],
          { type: "application/json" },
        ),
        p.name + ".json",
      );
      return;
    }
    if (a === "Duplicate preset") {
      add({
        ...p,
        id: crypto.randomUUID(),
        custom: true,
        name: p.name + " copy",
        defaultIntensity: edit.intensity,
      });
      return;
    }
    setName(a === "Rename preset" ? p.name : p.name + " — custom");
    setModal(a);
  }
  async function presetFile(file: File) {
    try {
      if (file.size > 32 * 1024 * 1024)
        throw Error("Choose a preset file smaller than 32 MB.");
      const s = await file.text();
      if (file.name.toLowerCase().endsWith(".cube")) {
        const identity: [number, number][] = [
          [0, 0],
          [1, 1],
        ];
        add({
          ...stocks[0],
          id: crypto.randomUUID(),
          name: file.name.replace(/\.cube$/i, ""),
          description: "Custom 3D color lookup table.",
          category: "Custom LUT",
          uses: [],
          grade: { ...neutral },
          curves: {
            rgb: identity,
            red: identity,
            green: identity,
            blue: identity,
          },
          tones: {
            shadows: [0, 0, 0],
            midtones: [0, 0, 0],
            highlights: [0, 0, 0],
          },
          hsl: Array.from({ length: 6 }, () => [0, 0, 0]),
          film: { grain: 0, vignette: 0, halation: 0, bloom: 0, sharpen: 0 },
          lut: parseCube(s),
          custom: true,
        });
      } else add(importPreset(s));
      setError("");
    } catch (e) {
      report((e as Error).message);
    }
  }
  async function runExport() {
    if (!photo || exportLock.current) return;
    exportLock.current = true;
    setProgress(0);
    setError("");
    try {
      const files = [
          { blob: photo.blob, name: photo.name },
          ...batch.map((f) => ({ blob: f, name: f.name })),
        ],
        entries: Record<string, Uint8Array> = {};
      for (let i = 0; i < files.length; i++) {
        const f = files[i],
          blob = await exportPhoto(f.blob, edit, opts, (n) =>
            setProgress(Math.round(((i + n / 100) * 100) / files.length)),
          );
        const filename =
          f.name.replace(/\.[^.]*$/, "") +
          " - " +
          p.name.replace(/[/\\]/g, "-") +
          "." +
          (opts.format === "jpeg" ? "jpg" : opts.format);
        if (files.length === 1) download(blob, filename);
        else
          entries[String(i + 1).padStart(2, "0") + "-" + filename] =
            new Uint8Array(await blob.arrayBuffer());
      }
      if (files.length > 1) {
        const bytes = zipSync(entries, { level: 0 });
        download(
          new Blob([new Uint8Array(bytes).buffer], { type: "application/zip" }),
          "KOMA-carousel.zip",
        );
      }
      setModal("");
      setNotice(
        files.length === 1 ? "Photograph exported" : "Carousel exported",
      );
    } catch (e) {
      report((e as Error).message);
    } finally {
      exportLock.current = false;
      setProgress(null);
    }
  }
  const dimensions = photo
    ? layout(photo.width, photo.height, edit.crop, opts.size)
    : null;
  return (
    <div
      className="app"
      onDragOver={(e) => {
        if (!modal && e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files[0];
        if (f && !modal) void load(f, f.name);
      }}
    >
      <header>
        <div className="brand">
          <span className="brandmark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <strong>
            KŌMA<span>.</span>
          </strong>
          <i className="divider" />
          <span className="wordmark">Film Studio</span>
        </div>
        <div className="header-actions">
          <button onClick={() => imageFile.current?.click()}>
            <Upload />
            Import<span className="desktop"> photo</span>
          </button>
          <button
            className="primary"
            disabled={!photo}
            onClick={() => {
              setBatch([]);
              setError("");
              setModal("Export photograph");
            }}
          >
            <Download />
            Export
          </button>
        </div>
      </header>
      <main>
        <div className="titlebar">
          <div>
            <div className="eyebrow">
              <span /> DIGITAL DARKROOM
            </div>
            <h1>Film workspace</h1>
          </div>
          <div className="local">
            <LockKeyhole size={13} /> Local processing
          </div>
        </div>
        {error && !modal && (
          <div role="alert" className="alert">
            {error}
            <IconButton label="Dismiss error" onClick={() => setError("")}>
              <X />
            </IconButton>
          </div>
        )}
        <div className="workspace">
          <Viewer
            photo={photo}
            edit={edit}
            cropping={cropOpen}
            change={history.change}
            undo={history.undo}
            redo={history.redo}
            canUndo={history.canUndo}
            canRedo={history.canRedo}
            reset={() => {
              const base = presets.find((s) => s.id === p.id) ?? stocks[0];
              history.change({
                preset: base,
                intensity: base.defaultIntensity,
                crop: freshCrop,
              });
            }}
            report={report}
          />
          <Inspector
            edit={edit}
            change={history.change}
            favorite={favorites.includes(p.id)}
            toggle={() =>
              changeFavorites((s) =>
                s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id],
              )
            }
            cropOpen={cropOpen}
            setCrop={setCrop}
            actions={actions}
            index={presets.findIndex((s) => s.id === p.id) + 1}
          />
        </div>
        <Library
          photo={photo}
          presets={presets}
          active={p.id}
          favorites={favorites}
          select={select}
        />
      </main>
      <input
        ref={imageFile}
        hidden
        type="file"
        accept="image/*"
        aria-label="Import photograph"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void load(f, f.name);
          e.target.value = "";
        }}
      />
      <input
        ref={lutFile}
        type="file"
        accept=".cube,.json"
        hidden
        aria-label="Import preset file"
        onChange={(e) => {
          if (e.target.files?.[0]) void presetFile(e.target.files[0]);
          e.target.value = "";
        }}
      />
      {over && (
        <div className="dropzone" onDragLeave={() => setOver(false)}>
          <Upload />
          Drop photograph to import
        </div>
      )}
      {notice && (
        <div role="status" className="toast">
          <Check />
          {notice}
        </div>
      )}
      <dialog
        ref={dialog}
        onCancel={(e) => {
          if (progress !== null) e.preventDefault();
          else setModal("");
        }}
      >
        <div className="dialoghead">
          <h2>{modal}</h2>
          <IconButton
            disabled={progress !== null}
            label="Close dialog"
            onClick={() => setModal("")}
          >
            <X />
          </IconButton>
        </div>
        {modal === "Export photograph" ? (
          <div className="dialogbody">
            <fieldset disabled={progress !== null}>
              <label>
                Image format
                <select
                  value={opts.format}
                  onChange={(e) =>
                    updateOptions({
                      ...opts,
                      format: e.target.value as Options["format"],
                    })
                  }
                >
                  <option value="jpeg">JPEG</option>
                  <option value="png">PNG</option>
                  {supportsWebp && <option value="webp">WebP</option>}
                </select>
              </label>
              <label>
                Output size
                <select
                  value={opts.size}
                  onChange={(e) =>
                    updateOptions({
                      ...opts,
                      size: e.target.value as Options["size"],
                    })
                  }
                >
                  <option value="original">Original resolution</option>
                  <option value="instagram">Instagram optimized</option>
                </select>
              </label>
              {opts.format !== "png" && (
                <Slider
                  label="Quality"
                  value={opts.quality}
                  min={1}
                  unit="%"
                  update={(v) => updateOptions({ ...opts, quality: v })}
                />
              )}
              <button onClick={() => batchFile.current?.click()}>
                <Plus />
                Add carousel photos
              </button>
              <input
                ref={batchFile}
                aria-label="Carousel photographs"
                hidden
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => setBatch(Array.from(e.target.files ?? []))}
              />
              {batch.length > 0 && (
                <p>{batch.length + 1} photographs · ZIP download</p>
              )}
            </fieldset>
            <div className="export-info">
              <Film />
              {dimensions?.width} × {dimensions?.height} px <span>sRGB</span>
            </div>
            {error && (
              <p role="alert" className="alert">
                {error}
              </p>
            )}
            <button
              disabled={progress !== null}
              className="primary wide"
              onClick={runExport}
            >
              <Download />
              {progress === null
                ? "Download " +
                  (batch.length ? "carousel" : opts.format.toUpperCase())
                : "Rendering " + progress + "%"}
            </button>
          </div>
        ) : (
          modal && (
            <form
              className="dialogbody"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  if (modal === "Delete preset") {
                    setCustom(
                      await updateList<Preset>("custom", (s) =>
                        s.filter((x) => x.id !== p.id),
                      ),
                    );
                    await changeFavorites((s) => s.filter((x) => x !== p.id));
                    history.reset(initial);
                  } else if (name.trim()) {
                    if (modal === "Rename preset") {
                      const next = { ...p, name: name.trim() };
                      setCustom(
                        await updateList<Preset>("custom", (s) =>
                          s.map((x) => (x.id === p.id ? next : x)),
                        ),
                      );
                      select(next);
                    } else
                      await add({
                        ...p,
                        id: crypto.randomUUID(),
                        name: name.trim(),
                        defaultIntensity: edit.intensity,
                        custom: true,
                      });
                  }
                  setModal("");
                } catch {
                  setModal("");
                  report("The preset library could not be updated.");
                }
              }}
            >
              {modal === "Delete preset" ? (
                <p>Delete “{p.name}” from this device?</p>
              ) : (
                <label>
                  Preset name
                  <input
                    autoFocus
                    required
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
              )}
              <button className="primary" type="submit">
                {modal === "Delete preset" ? "Delete preset" : "Save preset"}
              </button>
            </form>
          )
        )}
      </dialog>
    </div>
  );
}
