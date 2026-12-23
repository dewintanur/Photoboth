import { useEffect, useRef, useState } from "react";
import frameConfigs from "../data/frameConfigs";
import { createCanvasHelpers } from "../utils/canvasRenderer";

const FRAME_TEXT_FIELDS = {
  32: [
    {
      key: "caption",
      label: "Caption",
      defaultValue: "little moments, framed.",
      placeholder: "Tulis caption...",
    },
  ],
  33: [
    {
      key: "topText",
      label: "Teks kanan atas",
      defaultValue: "Floresça no seu tempo.",
      placeholder: "Teks kanan atas...",
    },
    {
      key: "bottomText",
      label: "Teks kiri bawah",
      defaultValue: "Há beleza em cada recomeço.",
      placeholder: "Teks kiri bawah...",
    },
  ],
  34: [
    {
      key: "label",
      label: "Teks kanan",
      defaultValue: "today's look",
      placeholder: "Tulis teks...",
    },
  ],
  35: [
    {
      key: "leftText",
      label: "Teks kiri",
      defaultValue: "(photo dump)",
      placeholder: "(photo dump)",
    },
    {
      key: "rightText",
      label: "Teks kanan",
      defaultValue: "(from Dec.)",
      placeholder: "(from Dec.)",
    },
  ],
};

const getDefaultTexts = (frameId) => {
  const fields = FRAME_TEXT_FIELDS[frameId] || [];
  return fields.reduce((acc, field) => {
    acc[field.key] = field.defaultValue;
    return acc;
  }, {});
};

const DEFAULT_ADJUSTMENT = { x: 0, y: 0, zoom: 1 };

function Result({ selectedFrame, photos, onRetake, onHome }) {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("original");
  const [customTexts, setCustomTexts] = useState(() =>
    getDefaultTexts(selectedFrame?.id),
  );
  const [adjustments, setAdjustments] = useState(() =>
    photos.map(() => ({ ...DEFAULT_ADJUSTMENT })),
  );
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const {
    loadImage,
    drawCover,
    renderBlooming,
    renderEnvelope,
    renderRibbonStamps,
    renderPhotoTray,
    renderScrapbook,
    renderCafeMemories,
    drawDenimStar,
    renderInstagramCute,
    renderFlorescaGrid,
    renderTodaysLook,
    renderPhotoDump,
  } = createCanvasHelpers(selectedFilter, adjustments);

  const createResult = async () => {
    try {
      setReady(false);
      setError("");

      const canvas = canvasRef.current;

      if (!canvas) {
        return;
      }

      const ctx = canvas.getContext("2d");

      const config = frameConfigs[selectedFrame.id];

      if (!config) {
        throw new Error(`Frame ${selectedFrame.id} belum punya config.`);
      }

      const isIOS =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const EXPORT_SCALE = 4;
      const MAX_CANVAS_AREA = isIOS ? 15_500_000 : 24_000_000;
      const baseArea = config.width * config.height;
      const scale = Math.min(
        EXPORT_SCALE,
        Math.max(
          1,
          Math.floor(Math.sqrt(MAX_CANVAS_AREA / baseArea) * 10) / 10,
        ),
      );

      /* =========================================
         CANVAS SIZE
      ========================================= */

      canvas.width = Math.round(config.width * scale);

      canvas.height = Math.round(config.height * scale);

      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      /* =========================================
         LOAD FRAME
      ========================================= */

      const frame = await loadImage(selectedFrame.image);

      /* =========================================
         LOAD PHOTOS
      ========================================= */

      const loadedPhotos = await Promise.all(
        photos.map(async (photo, index) => {
          const img = await loadImage(photo);
          img._photoIndex = index;
          return img;
        }),
      );

      /* =========================================
         CLEAR CANVAS
      ========================================= */

      ctx.clearRect(0, 0, config.width, config.height);

      if (selectedFrame.id === 14) {
        renderBlooming(ctx, loadedPhotos);
      } else if (selectedFrame.id === 32) {
        renderInstagramCute(ctx, loadedPhotos, customTexts);
      } else if (selectedFrame.id === 33) {
        renderFlorescaGrid(ctx, frame, loadedPhotos, customTexts);
      } else if (selectedFrame.id === 34) {
        renderTodaysLook(ctx, frame, loadedPhotos, customTexts);
      } else if (selectedFrame.id === 35) {
        renderPhotoDump(ctx, frame, loadedPhotos, config.slots, customTexts);
      } else if (selectedFrame.id === 15 || selectedFrame.id === 16) {
        renderEnvelope(ctx, frame, loadedPhotos);
      } else if (selectedFrame.id === 21) {
        ctx.drawImage(frame, 0, 0, config.width, config.height);
        renderRibbonStamps(ctx, loadedPhotos);
      } else if (selectedFrame.id === 27) {
        renderPhotoTray(ctx, frame, loadedPhotos);
      } else if (selectedFrame.id === 28) {
        await renderScrapbook(ctx, frame, loadedPhotos, config.slots);
      } else if (selectedFrame.id === 29) {
        await renderCafeMemories(ctx, frame, loadedPhotos, config.slots);
      } else {
        if (Number(selectedFrame.id) === 31) {
          const starImage = new Image();
          starImage.onload = () => {
            drawDenimStar(ctx, starImage);
          };
          starImage.src = "/frames/bintang31.png";
        }

        ctx.drawImage(frame, 0, 0, config.width, config.height);

        loadedPhotos.forEach((photo, index) => {
          const slot = config.slots?.[index];
          if (!slot) {
            return;
          }
          drawCover(ctx, photo, slot.x, slot.y, slot.width, slot.height);
        });
      }

      setReady(true);
    } catch (err) {
      console.error("CREATE RESULT ERROR:", err);

      setError(
        err?.message || "Something went wrong while creating your photo.",
      );
    }
  };

  /* =====================================================
     CREATE RESULT WHEN DATA CHANGES
  ===================================================== */

  useEffect(() => {
    setCustomTexts(getDefaultTexts(selectedFrame?.id));
  }, [selectedFrame?.id]);

  useEffect(() => {
    setAdjustments(photos.map(() => ({ ...DEFAULT_ADJUSTMENT })));
    setActivePhotoIndex(0);
  }, [photos, selectedFrame?.id]);

  useEffect(() => {
    if (!selectedFrame || !photos?.length) {
      return;
    }

    const timer = setTimeout(() => {
      createResult();
    }, 80);

    return () => clearTimeout(timer);
  }, [selectedFrame, photos, selectedFilter, customTexts, adjustments]);
  /* =====================================================
     DOWNLOAD
  ===================================================== */

  const download = () => {
    const canvas = canvasRef.current;

    if (!canvas || !ready) {
      return;
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return;
        }

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        const now = new Date();
        const pad = (n) => String(n).padStart(2, "0");
        const datePart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        const timePart = `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
        const frameSlug = selectedFrame.name
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");

        link.download = `snapbooth-${frameSlug}-${datePart}_${timePart}.png`;

        document.body.appendChild(link);

        link.click();

        link.remove();

        URL.revokeObjectURL(url);
      },

      "image/png",

      1,
    );
  };

  /* =====================================================
     PHOTO COUNT
  ===================================================== */

  const photoCount = selectedFrame?.photoCount || photos.length;

  /* =====================================================
     UI
  ===================================================== */

  return (
    <main className="final-page">
      {/* =================================================
          HEADER
      ================================================= */}

      <header className="final-header">
        <button className="text-button" onClick={onHome}>
          ← Home
        </button>

        <div className="final-logo">SNAPBOOTH</div>

        <span>
          {String(photoCount).padStart(2, "0")}

          {" / "}

          {String(photoCount).padStart(2, "0")}
        </span>
      </header>

      {/* =================================================
          CONTENT
      ================================================= */}

      <section className="final-container">
        {/* TITLE */}

        <div className="final-title">
          <span>✦ ALL DONE ✦</span>

          <h1>
            Your memory is
            <em> ready.</em>
          </h1>

          <p>Save it somewhere special.</p>
        </div>

        {/* GRID */}

        <div className="final-grid">
          {/* =============================================
              RESULT
          ============================================= */}

          <div className="photostrip-area">
            {/* ERROR */}

            {error && <div className="result-error">{error}</div>}

            {/* LOADING */}

            {!ready && !error && (
              <div className="result-loader">
                <div className="loader-circle" />

                <p>Creating your photo...</p>
              </div>
            )}

            {/* CANVAS */}

            <canvas
              ref={canvasRef}
              className={`result-canvas ${ready ? "show" : ""}`}
            />
          </div>

          {/* =============================================
              DOWNLOAD PANEL
          ============================================= */}

          <aside className="download-panel">
            <span className="panel-label">YOUR FRAME</span>

            <h2>{selectedFrame.name}</h2>

            <p>
              {photoCount}{" "}
              {photoCount === 1 ? "little moment" : "little moments"}, captured
              forever.
            </p>

            <div className="panel-line" />
            {/* =============================================
    FILTER
============================================= */}

            <div className="filter-section">
              <span className="filter-label">PHOTO FILTER</span>

              <div className="filter-options">
                <button
                  type="button"
                  className={`filter-button ${
                    selectedFilter === "original" ? "active" : ""
                  }`}
                  onClick={() => setSelectedFilter("original")}
                >
                  Original
                </button>

                <button
                  type="button"
                  className={`filter-button ${
                    selectedFilter === "bw" ? "active" : ""
                  }`}
                  onClick={() => setSelectedFilter("bw")}
                >
                  B&W
                </button>

                <button
                  type="button"
                  className={`filter-button ${
                    selectedFilter === "sepia" ? "active" : ""
                  }`}
                  onClick={() => setSelectedFilter("sepia")}
                >
                  Sepia
                </button>

                <button
                  type="button"
                  className={`filter-button ${
                    selectedFilter === "vintage" ? "active" : ""
                  }`}
                  onClick={() => setSelectedFilter("vintage")}
                >
                  Vintage
                </button>
              </div>
            </div>
            {/* =============================================
                CUSTOM TEXT (IF SUPPORTED)
            ============================================= */}

            {FRAME_TEXT_FIELDS[selectedFrame?.id] && (
              <div className="text-editor-section">
                <span className="filter-label">FRAME TEXT</span>

                <div className="text-editor-fields">
                  {FRAME_TEXT_FIELDS[selectedFrame.id].map((field) => (
                    <label key={field.key} className="text-editor-field">
                      <span>{field.label}</span>
                      <input
                        type="text"
                        className="text-editor-input"
                        value={customTexts[field.key] ?? ""}
                        placeholder={field.placeholder}
                        maxLength={48}
                        onChange={(e) =>
                          setCustomTexts((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* =============================================
                ADJUST PHOTO POSITION & ZOOM
            ============================================= */}

            <div className="adjust-section">
              <div className="adjust-header">
                <span className="filter-label">ADJUST PHOTO</span>
                <button
                  type="button"
                  className="adjust-reset"
                  onClick={() =>
                    setAdjustments((prev) =>
                      prev.map((item, idx) =>
                        idx === activePhotoIndex
                          ? { ...DEFAULT_ADJUSTMENT }
                          : item,
                      ),
                    )
                  }
                >
                  ↻ Reset
                </button>
              </div>

              {photos.length > 1 && (
                <div className="adjust-photo-tabs">
                  {photos.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`adjust-tab ${
                        activePhotoIndex === idx ? "active" : ""
                      }`}
                      onClick={() => setActivePhotoIndex(idx)}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </button>
                  ))}
                </div>
              )}

              {(() => {
                const current =
                  adjustments[activePhotoIndex] || DEFAULT_ADJUSTMENT;
                const updateField = (key, value) => {
                  setAdjustments((prev) =>
                    prev.map((item, idx) =>
                      idx === activePhotoIndex
                        ? { ...item, [key]: value }
                        : item,
                    ),
                  );
                };

                return (
                  <div className="adjust-sliders">
                    <label className="adjust-row">
                      <div>
                        <span>Geser Kiri / Kanan</span>
                        <small>{current.x}%</small>
                      </div>
                      <input
                        type="range"
                        min="-100"
                        max="100"
                        step="1"
                        value={current.x}
                        onChange={(e) =>
                          updateField("x", Number(e.target.value))
                        }
                      />
                    </label>

                    <label className="adjust-row">
                      <div>
                        <span>Geser Atas / Bawah</span>
                        <small>{current.y}%</small>
                      </div>
                      <input
                        type="range"
                        min="-100"
                        max="100"
                        step="1"
                        value={current.y}
                        onChange={(e) =>
                          updateField("y", Number(e.target.value))
                        }
                      />
                    </label>

                    <label className="adjust-row">
                      <div>
                        <span>Zoom</span>
                        <small>{current.zoom.toFixed(2)}×</small>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="2.5"
                        step="0.05"
                        value={current.zoom}
                        onChange={(e) =>
                          updateField("zoom", Number(e.target.value))
                        }
                      />
                    </label>
                  </div>
                );
              })()}
            </div>

            {/* DOWNLOAD */}

            <button
              className="download-main"
              onClick={download}
              disabled={!ready}
            >
              DOWNLOAD PHOTO
              <span>↓</span>
            </button>

            {/* RETAKE */}

            <button className="secondary-action" onClick={onRetake}>
              ↻ Retake photos
            </button>

            {/* CHANGE FRAME */}

            <button className="secondary-action" onClick={onHome}>
              Change frame
            </button>
          </aside>
        </div>
      </section>
    </main>
  );
}

export default Result;
