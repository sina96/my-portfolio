import type { CSSProperties } from "react";
import { NETWORK } from "@/app/(site)/data/system";
import { SystemGlyph } from "./SystemGlyph";

/**
 * Both request paths as rows of steps (two columns on phones). They are ordered lists, so screen readers
 * get the steps directly; the arrows and the stepping highlight are decorative CSS.
 */
export function NetworkDiagram() {
  return (
    <div className="site-flows">
      {Object.values(NETWORK).map(({ label, steps }) => (
        <section key={label} aria-labelledby={`system-flow-${label}`}>
          <h2 id={`system-flow-${label}`}>{label}</h2>
          <ol className="site-flow">
            {steps.map((step, index) => (
              <li key={`${step.label}-${index}`} style={{ "--step": index } as CSSProperties}>
                <SystemGlyph icon={step.icon} size={32} />
                <strong>{step.label}</strong>
                <span>{step.by}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
