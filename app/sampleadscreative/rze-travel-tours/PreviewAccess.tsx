import Image from "next/image";
import Link from "next/link";
import s from "./proposal.module.css";

export default function PreviewAccess({ reason }: { reason?: string }) {
  const message = reason === "invalid" ? "That password wasn’t recognised. Please try again." : reason === "expired" ? "This preview’s viewing window has ended. Please contact Owen." : reason === "unavailable" ? "Access is temporarily unavailable. Please try again shortly." : null;
  return <main className={s.accessPage}>
    <div className={s.accessCard}>
      <Link href="/" className={s.brand}><Image src="/images/build-with-owen-logo.png" alt="" width={36} height={36} /><span>Build With <strong>Owen<span className="blue">.</span></strong></span></Link>
      <p className="eyebrow">PREPARED FOR RZE TRAVEL &amp; TOURS</p>
      <h1>Your creative preview<span className="blue">.</span></h1>
      <p>Enter the password Owen shared with you to view your proposal and sample video.</p>
      <form action="/api/sampleadscreative/rze-travel-tours/access" method="post">
        <label htmlFor="preview-password">Preview password</label>
        <input id="preview-password" name="password" type="password" autoComplete="current-password" maxLength={256} required aria-describedby={message ? "access-message" : undefined} />
        {message && <p id="access-message" role="alert">{message}</p>}
        <button className="button" type="submit">Open your preview</button>
      </form>
      <small>Your 72-hour viewing window begins on your first successful login.</small>
      <a className={s.accessContact} href="mailto:info@buildwithowen.com">info@buildwithowen.com</a>
    </div>
  </main>;
}
