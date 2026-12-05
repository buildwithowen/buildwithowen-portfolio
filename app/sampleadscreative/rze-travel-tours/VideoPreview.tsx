"use client";

import { useEffect, useRef, useState } from "react";
import s from "./proposal.module.css";

export default function VideoPreview() {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const accessRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  function close() {
    accessRequest.current?.abort();
    player.current?.pause();
    dialog.current?.close();
  }

  return (
    <>
      <button ref={trigger} type="button" className={`button ${s.watchButton}`} aria-haspopup="dialog" onClick={async () => {
        setError("");
        setReady(false);
        dialog.current?.showModal();
        setOpen(true);
        const controller = new AbortController();
        accessRequest.current = controller;
        try {
          const response = await fetch("/api/sampleadscreative/rze-travel-tours/access", {
            method: "POST", headers: { Accept: "application/json" }, signal: controller.signal,
          });
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error(result.error || "The preview is temporarily unavailable. Please try again.");
          if (!controller.signal.aborted) setReady(true);
        } catch (reason) {
          if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "The preview could not be loaded. Please try again.");
        }
      }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
        Watch sample video
      </button>
      <dialog ref={dialog} className={s.videoDialog} aria-labelledby="video-preview-title" onCancel={close}
        onClose={() => { accessRequest.current?.abort(); player.current?.pause(); setOpen(false); setReady(false); trigger.current?.focus({ preventScroll: true }); }}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
        }}>
        <div className={s.videoHeader}>
          <div><p className="eyebrow">BUILD WITH OWEN / CREATIVE PREVIEW</p><h2 id="video-preview-title">RZE Travel &amp; Tours<span className="blue">.</span></h2></div>
          <button type="button" className={s.videoClose} aria-label="Close video preview" onClick={close} autoFocus>×</button>
        </div>
        {open && ready && <div className={s.videoStage}>
          <video ref={player} controls playsInline preload="metadata" controlsList="nodownload noremoteplayback nofullscreen"
            disablePictureInPicture disableRemotePlayback aria-label="RZE Travel & Tours sample video with original audio"
            onContextMenu={event => event.preventDefault()} onError={() => setError("The preview could not be loaded. Please close this window and try again.")}>
            <source src="/api/sampleadscreative/rze-travel-tours/video" type="video/mp4" />
            Your browser does not support this video.
          </video>

        </div>}
        {error ? <p className={s.videoNote} role="alert">{error}</p>
          : <p className={s.videoNote} role="status">{ready ? "Press play to watch with sound. Use the player controls to adjust the volume." : "Preparing your preview…"}</p>}
      </dialog>
    </>
  );
}
