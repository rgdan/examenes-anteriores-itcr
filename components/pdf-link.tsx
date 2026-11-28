"use client";

import { useId, useRef, useState, type MouseEvent } from "react";
import { href, type Locale } from "../lib/paths";
import { strings } from "../lib/i18n";

export function PdfLink({
  path,
  title,
  label,
  locale,
  primary = false,
}: {
  path: string;
  title: string;
  label: string;
  locale: Locale;
  primary?: boolean;
}) {
  const t = strings(locale);
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const id = useId();
  const url = href(`/${path.split("/").map(encodeURIComponent).join("/")}`);
  function preview(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0 ||
      matchMedia("(pointer: coarse)").matches ||
      !dialog.current?.showModal
    )
      return;
    event.preventDefault();
    setLoaded(false);
    setActive(true);
    dialog.current.showModal();
  }
  return (
    <>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={`doc-link${primary ? " primary" : ""}`}
        onClick={preview}
      >
        {label}
        <span className="sr-only">: {title}</span>
      </a>
      <dialog
        ref={dialog}
        className="pdf-dialog"
        aria-labelledby={id}
        onClose={() => setActive(false)}
      >
        <div className="dialog-header">
          <h2 id={id}>{title}</h2>
          <button
            type="button"
            className="utility-button"
            onClick={() => dialog.current?.close()}
          >
            {t.close}
          </button>
        </div>
        {active && (
          <>
            <div className="pdf-status">
              {!loaded && <p role="status">{t.loadingPdf}</p>}
              <a href={url} target="_blank" rel="noopener noreferrer">
                {t.openPdf}
              </a>
            </div>
            <iframe
              className="pdf-frame"
              src={url}
              title={title}
              onLoad={() => setLoaded(true)}
            />
          </>
        )}
      </dialog>
    </>
  );
}
