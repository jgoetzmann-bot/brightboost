import { useState, type ReactNode } from "react";
import { FlaskConical, ChevronDown } from "lucide-react";
import "./experiment.css";

/** Closing the experiment also stops any local replay. */
export function Experiment({
  title,
  children,
  onOpen,
}: {
  title: string;
  children: ReactNode;
  onOpen?: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="bb-lab"
      onToggle={(e) => {
        setOpen(e.currentTarget.open);
        if (e.currentTarget.open) onOpen?.();
      }}
    >
      <summary>
        <FlaskConical size={19} aria-hidden />
        {title}
        <ChevronDown size={18} aria-hidden />
      </summary>
      {open && <div className="bb-lab-body">{children}</div>}
    </details>
  );
}

export function Meter({
  label,
  value,
  total,
  suffix,
}: {
  label: ReactNode;
  value: number;
  total: number;
  suffix?: string;
}) {
  return (
    <div className="bb-meter">
      <span>{label}</span>
      <span aria-hidden="true">
        <i style={{ width: (100 * value) / total + "%" }} />
      </span>
      <strong>{suffix ?? value + "/" + total}</strong>
    </div>
  );
}
