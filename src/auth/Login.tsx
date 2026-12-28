import { createRoot, type Root } from "react-dom/client";
import { useRef, useState } from "react";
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
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
function Login({ t, providers, submit, oauth, showReset }: Props) {
  const mode = useAuthMode((s) => s.mode);
  const msg = useRef<HTMLParagraphElement>(null),
    btn = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  // На телефоне фокус сразу открыл бы клавиатуру поверх формы.
  const focus = matchMedia("(hover: hover)").matches;
  const enabled = ["google", "apple", "facebook"].filter((k) => providers[k]);
  return (
    <>
      <h1 className="gh1">{t(mode === "in" ? "hIn" : "hUp")}</h1>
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
        <div className="gfield">
          <label htmlFor="g-email">{t("email")}</label>
          <input
            id="g-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            autoFocus={focus}
          />
        </div>
        <div className="gfield">
          <label htmlFor="g-pass">{t("pass")}</label>
          <input
            id="g-pass"
            type={shown ? "text" : "password"}
            aria-describedby={mode === "up" ? "g-hint" : undefined}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            required
          />
          <button
            type="button"
            className="gshow"
            onClick={() => setShown(!shown)}
          >
            {t(shown ? "hide" : "show")}
          </button>
          {mode === "up" && <small id="g-hint">{t("passHint")}</small>}
        </div>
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
          {k === "google" && <GoogleMark />}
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
