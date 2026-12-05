"use client";

import { useEffect, useRef, useState } from "react";
import s from "./proposal.module.css";

export default function VideoPreview() {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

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
        setFailed(false);
        dialog.current?.showModal();
        setOpen(true);
      }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
        Watch sample video
      </button>
      <dialog ref={dialog} className={s.videoDialog} aria-labelledby="video-preview-title" onCancel={close}
        onClose={() => { player.current?.pause(); setOpen(false); trigger.current?.focus({ preventScroll: true }); }}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
        }}>
        <div className={s.videoHeader}>
          <div><p className="eyebrow">BUILD WITH OWEN / CREATIVE PREVIEW</p><h2 id="video-preview-title">RZE Travel &amp; Tours<span className="blue">.</span></h2></div>
          <button type="button" className={s.videoClose} aria-label="Close video preview" onClick={close} autoFocus>×</button>
        </div>
        {open && <div className={s.videoStage}>
          <video ref={player} controls playsInline preload="metadata" controlsList="nodownload noremoteplayback nofullscreen"
            disablePictureInPicture disableRemotePlayback aria-label="RZE Travel & Tours sample video with original audio"
            onContextMenu={event => event.preventDefault()} onError={() => setFailed(true)}>
            <source src="/api/sampleadscreative/rze-travel-tours/video" type="video/mp4" />
            Your browser does not support this video.
          </video>

        </div>}
        {failed ? <p className={s.videoNote} role="alert">The preview could not be loaded. Please close this window and try again.</p>
          : <p className={s.videoNote}>Press play to watch with sound. Use the player controls to adjust the volume.</p>}
      </dialog>
    </>
  );
}
