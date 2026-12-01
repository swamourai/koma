import { useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
export function IconButton({
  label,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-label={label} title={label} {...rest}>
      {children}
    </button>
  );
}
export function Slider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
  update,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  update: (v: number, group: boolean) => void;
}) {
  const dragging = useRef(false),
    changed = useRef(false);
  return (
    <label className="slider">
      <span>
        {label}
        <output>
          {value}
          {unit}
        </output>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{
          background: `linear-gradient(to right,var(--accent) ${((value - min) / (max - min)) * 100}%,var(--line) 0)`,
        }}
        onPointerDown={() => {
          dragging.current = true;
          changed.current = false;
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
        onBlur={() => {
          dragging.current = false;
        }}
        onChange={(e) => {
          update(+e.target.value, dragging.current && changed.current);
          changed.current = true;
        }}
      />
    </label>
  );
}
