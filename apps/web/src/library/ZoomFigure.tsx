import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ZoomView } from "./ZoomView";

/** A figure that opens full screen in the zoom viewer. It stays a link, so it can still be opened in a new tab. */
export function ZoomFigure({ src, alt, width, height }: { src: string; alt: string; width?: number; height?: number }) {
  const [open, setOpen] = useState(false);
  const link = useRef<HTMLAnchorElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!open || !d) return;
    // showModal keeps focus inside and the page behind still; without it the dialog is simply shown.
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
    // Back to the figure only once the dialog has gone: until then the page behind it cannot take focus.
    const from = link.current;
    return () => from?.focus({ preventScroll: true });
  }, [open]);

  const show = (e: MouseEvent) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    setOpen(true);
  };
  const close = () => setOpen(false);

  return (
    <>
      <a href={src} target="_blank" rel="noopener" ref={link} onClick={show} className="zoomable">
        <img src={src} alt={alt} loading="lazy" width={width} height={height} />
      </a>
      {open && (
        <dialog ref={dialog} className="figure-viewer" aria-label={alt} onClose={close}
          onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); close(); } }}>
          <button type="button" className="chip figure-close" onClick={close}>Close</button>
          <ZoomView src={src} alt={alt} whole="Whole drawing" />
        </dialog>
      )}
    </>
  );
}
