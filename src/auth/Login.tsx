import { createRoot, type Root } from "react-dom/client";
import { useRef } from "react";
import { create } from "zustand";
type Mode = "in" | "up";
export const useAuthMode = create<{ mode: Mode }>(() => ({ mode: "in" }));
interface Props {
  t: (key: string) => string;
  providers: Record<string, boolean>;
  submit: (
    form: HTMLFormElement,
    msg: HTMLParagraphElement,
    button: HTMLButtonElement,
  ) => void;
  oauth: (provider: string, msg: HTMLParagraphElement) => void;
  showReset: () => void;
}
function Login({ t, providers, submit, oauth, showReset }: Props) {
  const mode = useAuthMode((s) => s.mode);
  const msg = useRef<HTMLParagraphElement>(null),
    btn = useRef<HTMLButtonElement>(null);
  const enabled = ["google", "apple", "facebook"].filter((k) => providers[k]);
  return (
    <>
      <div className="gtabs">
        {(["in", "up"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={mode === k}
            onClick={() => useAuthMode.setState({ mode: k })}
          >
            {t(k === "in" ? "tIn" : "tUp")}
          </button>
        ))}
      </div>
      <form
        key={mode}
        className="gform"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit(e.currentTarget, msg.current!, btn.current!);
        }}
      >
        <label className="gfield">
          <span>{t("email")}</span>
          <input
            id="g-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            autoFocus
          />
        </label>
        <label className="gfield">
          <span>{t("pass")}</span>
          <input
            id="g-pass"
            type="password"
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            required
          />
        </label>
        <p ref={msg} className="gmsg" aria-live="polite" />
        <button ref={btn} className="gbtn" type="submit">
          {t(mode === "in" ? "goIn" : "goUp")}
        </button>
        {mode === "in" && (
          <button type="button" className="glink" onClick={showReset}>
            {t("forgot")}
          </button>
        )}
      </form>
      {!!enabled.length && <div className="gor">{t("or")}</div>}
      {enabled.map((k) => (
        <button
          key={k}
          type="button"
          className={"gprov " + k}
          onClick={() => oauth(k, msg.current!)}
        >
          {t(k)}
        </button>
      ))}
      <p className="glegal">
        {t("legalA")}
        <a href="/terms/" target="_blank" rel="noopener">
          {t("legalT")}
        </a>
        {t("legalAnd")}
        <a href="/privacy/" target="_blank" rel="noopener">
          {t("legalP")}
        </a>
      </p>
    </>
  );
}
let root: Root | undefined;
export function mountLogin(card: HTMLElement, props: Props) {
  const host = document.createElement("div");
  host.style.display = "contents";
  card.append(host);
  root = createRoot(host);
  root.render(<Login {...props} />);
}
export function unmountLogin() {
  root?.unmount();
  root = undefined;
}
