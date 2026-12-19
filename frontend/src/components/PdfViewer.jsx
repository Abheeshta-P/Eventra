"use client";
import React, { useEffect, useRef, useState } from "react";
import Loading from "./Loading";

function PdfViewer({
  src,
  title = "Invitation PDF",
  heightClassName = "h-[360px] sm:h-[440px] lg:h-[480px]",
  onPagesLoaded,
}) {
  const containerRef = useRef(null);
  const onPagesLoadedRef = useRef(onPagesLoaded);
  onPagesLoadedRef.current = onPagesLoaded;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [containerWidth, setContainerWidth] = useState(0);
  const [retryCount, setRetryCount] = useState(0);

  // Track container width for crisp responsive scaling
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const nextWidth = el.clientWidth;
      if (nextWidth > 0) {
        setContainerWidth(nextWidth);
      }
    };

    updateWidth();

    if (typeof ResizeObserver !== "undefined") {
      let timer;
      const observer = new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(updateWidth, 120);
      });
      observer.observe(el);
      return () => {
        clearTimeout(timer);
        observer.disconnect();
      };
    }
  }, []);

  useEffect(() => {
    if (!src || !containerWidth) return;

    let cancelled = false;
    const renderTasks = [];
    let pdfDoc = null;

    async function loadAndRenderPdf() {
      const pagesEl = containerRef.current?.querySelector("[data-pdf-pages]");
      if (!pagesEl) return;

      setLoading(true);
      setError("");

      try {
        const res = await fetch(src, { credentials: "omit" });
        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          throw new Error(errData?.error || "Unable to load invitation PDF.");
        }
        const arrayBuffer = await res.arrayBuffer();
        if (cancelled) return;

        const pdfjsLib = await import("pdfjs-dist/build/pdf");
        if (cancelled) return;

        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";

        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        pdfDoc = await loadingTask.promise;
        if (cancelled) return;

        if (typeof onPagesLoadedRef.current === "function") {
          onPagesLoadedRef.current(pdfDoc.numPages);
        }
        pagesEl.innerHTML = "";

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetCssWidth = Math.max(containerWidth - 18, 200);

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
          if (cancelled) break;
          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) break;

          const baseViewport = page.getViewport({ scale: 1 });
          const scale = targetCssWidth / baseViewport.width;
          const viewport = page.getViewport({ scale: scale * dpr });

          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${Math.floor(targetCssWidth)}px`;
          canvas.style.height = `${Math.floor(baseViewport.height * scale)}px`;
          canvas.className = "rounded-lg shadow-xs bg-white mx-auto block border border-zinc-200";
          canvas.setAttribute("aria-label", `${title} - Page ${pageNum}`);

          const ctx = canvas.getContext("2d");
          pagesEl.appendChild(canvas);

          const task = page.render({ canvasContext: ctx, viewport });
          renderTasks.push(task);
          await task.promise;
        }
      } catch (err) {
        if (!cancelled) {
          console.error("PDF rendering error:", err);
          setError(err?.message || "Unable to display PDF inline.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAndRenderPdf();

    return () => {
      cancelled = true;
      renderTasks.forEach((t) => {
        try {
          t.cancel();
        } catch {
          // ignore cancelled render tasks
        }
      });
      if (pdfDoc) {
        try {
          pdfDoc.destroy();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [src, containerWidth, title, retryCount]);

  return (
    <div ref={containerRef} className="w-full relative">
      {loading && (
        <div className={`${heightClassName} flex flex-col items-center justify-center bg-white rounded-xl border border-zinc-200 text-zinc-500 gap-2`}>
          <Loading fullScreen={false} size={56} className="h-auto" />
          <span className="text-xs font-medium">Loading invitation PDF...</span>
        </div>
      )}

      {error && !loading && (
        <div className={`${heightClassName} flex flex-col items-center justify-center text-center px-4 bg-white rounded-xl border border-zinc-200 text-xs text-zinc-600 gap-2.5`}>
          <p className="font-semibold text-zinc-800 max-w-xs">{error}</p>
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-zinc-300 text-zinc-800 text-[11px] font-semibold transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      <div
        data-pdf-pages=""
        className={`${loading || error ? "hidden" : "block"} ${heightClassName} overflow-y-auto overflow-x-hidden scrollbar-thin bg-zinc-200/50 p-2 rounded-xl border border-zinc-200 space-y-2.5`}
      />
    </div>
  );
}

export default PdfViewer;
