import { forwardRef, type ButtonHTMLAttributes } from "react";

interface VsButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: "pink" | "teal" | "ghost";
  size?: "md" | "sm";
  loading?: boolean;
}

/** Botão "de painel de TV" com as cores do tema. `loading` mostra um spinner e desabilita. */
const VsButton = forwardRef<HTMLButtonElement, VsButtonProps>(
  ({ tone = "pink", size = "md", loading = false, disabled, className, children, type = "button", ...rest }, ref) => {
    const classes = [
      "vs-btn",
      tone !== "pink" && `vs-btn--${tone}`,
      size === "sm" && "vs-btn--sm",
      className,
    ]
      .filter(Boolean)
      .join(" ");
    return (
      <button
        ref={ref}
        type={type}
        className={classes}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...rest}
      >
        {loading && <span className="vs-spinner" aria-hidden="true" />}
        {children}
      </button>
    );
  },
);

VsButton.displayName = "VsButton";
export default VsButton;
