"use client";

import { useId, useRef, useState, type MouseEvent } from "react";
import pdfLinkStyles from "./pdf-link.module.css";
import { href } from "../lib/paths";
import { labels } from "../lib/labels";

export function PdfLink({
  path,
  title,
  label,
  primary = false,
}: {
  path: string;
  title: string;
  label: string;
  primary?: boolean;
}) {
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
        className={`doc-link ${pdfLinkStyles["doc-link"]}${primary ? " primary " + pdfLinkStyles.primary : ""}`}
        onClick={preview}
      >
        {label}
        <span className="sr-only">: {title}</span>
      </a>
      <dialog
        ref={dialog}
        className={`pdf-dialog ${pdfLinkStyles["pdf-dialog"]}`}
        aria-labelledby={id}
        onClose={() => setActive(false)}
      >
        <div className={`dialog-header ${pdfLinkStyles["dialog-header"]}`}>
          <h2 id={id}>{title}</h2>
          <button
            type="button"
            className={`utility-button ${pdfLinkStyles["utility-button"]}`}
            onClick={() => dialog.current?.close()}
          >
            {labels.close}
          </button>
        </div>
        {active && (
          <>
            <div className={`pdf-status ${pdfLinkStyles["pdf-status"]}`}>
              {!loaded && <p role="status">{labels.loadingPdf}</p>}
              <a href={url} target="_blank" rel="noopener noreferrer">
                {labels.openPdf}
              </a>
            </div>
            <iframe
              className={`pdf-frame ${pdfLinkStyles["pdf-frame"]}`}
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
