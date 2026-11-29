/* Full-screen photo background with a very slow zoom.
   props:
     src            = background image URL
     position       = CSS background-position for the background
     veil           = optional color/gradient laid over the photo
     overlay        = optional cut-out image (transparent PNG/WebP) laid on top of the background
     overlayOpacity = how strong the cut-out is (0 to 1) */
export default function PhotoBackdrop({ src, position = "center", veil = "transparent", overlay, overlayOpacity = 0.55 }) {
  return (
    <div className="photo-bg" aria-hidden="true">
      <div className="photo-bg-img" style={{ backgroundImage: `url(${src})`, backgroundPosition: position }} />
      {overlay && <img className="photo-bg-overlay" src={overlay} alt="" style={{ opacity: overlayOpacity }} />}
      <div className="photo-bg-veil" style={{ background: veil }} />
    </div>
  );
}
