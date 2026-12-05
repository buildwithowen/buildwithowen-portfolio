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

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  function close() {
    player.current?.pause();
    dialog.current?.close();
  }

  return (
    <>
      <button ref={trigger} type="button" className={`button ${s.watchButton}`} aria-haspopup="dialog" onClick={() => {
        setError("");
        setReady(false);
        dialog.current?.showModal();
        setOpen(true);
        const video = player.current;
        if (!video) return;
        video.src = "/api/sampleadscreative/rze-travel-tours/video";
        video.muted = false;
        // Keep play() inside this click handler, before any asynchronous work,
        // so mobile Safari retains the user's permission to play with audio.
        void video.play().catch(reason => {
          if (!dialog.current?.open || reason?.name === "AbortError") return;
          if (reason?.name === "NotAllowedError") setReady(true);
          else setError("The preview could not be loaded. Please close this window and try again.");
        });
      }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
        Watch sample video
      </button>
      <dialog ref={dialog} className={s.videoDialog} aria-label="RZE Travel & Tours sample video" onCancel={close}
        onClose={() => {
          const video = player.current;
          video?.pause();
          video?.removeAttribute("src");
          video?.load();
          setOpen(false);
          setReady(false);
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
        }}>
        <button type="button" className={s.videoClose} aria-label="Close video preview" onClick={close} autoFocus>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6" /></svg>
        </button>
        <div className={s.videoStage}>
          <video ref={player} controls playsInline preload="none" controlsList="nodownload noremoteplayback nofullscreen"
            disablePictureInPicture disableRemotePlayback aria-label="RZE Travel & Tours sample video with original audio"
            onLoadedData={() => setReady(true)} onPlaying={() => setReady(true)}
            onWaiting={() => { if (dialog.current?.open) setReady(false); }}
            onContextMenu={event => event.preventDefault()} onError={() => {
              if (dialog.current?.open) setError("This preview is unavailable or has expired. Please close this window and try again.");
            }}>
            Your browser does not support this video.
          </video>

        </div>
        {error ? <p className={s.videoError} role="alert">{error}</p>
          : !ready && <div className={s.videoLoading} role="status" aria-label="Loading video preview"><span aria-hidden="true" /></div>}
      </dialog>
    </>
  );
}
