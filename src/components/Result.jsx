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

function Result({ selectedFrame, photos, onRetake, onHome }) {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("original");
  const [customTexts, setCustomTexts] = useState(() =>
    getDefaultTexts(selectedFrame?.id),
  );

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
  } = createCanvasHelpers(selectedFilter);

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
        photos.map((photo) => loadImage(photo)),
      );

      /* =========================================
         CLEAR CANVAS
      ========================================= */

      ctx.clearRect(0, 0, config.width, config.height);

      /* =================================================
         FRAME 14 - BLOOMING
      ================================================= */

      if (selectedFrame.id === 14) {
        renderBlooming(ctx, loadedPhotos);

        setReady(true);

        return;
      }

      /* =================================================
         FRAME 32 - IG CUTE POST
      ================================================= */

      if (selectedFrame.id === 32) {
        renderInstagramCute(ctx, loadedPhotos, customTexts);

        setReady(true);

        return;
      }

      if (selectedFrame.id === 33) {
        renderFlorescaGrid(ctx, frame, loadedPhotos, customTexts);

        setReady(true);

        return;
      }

      if (selectedFrame.id === 34) {
        renderTodaysLook(ctx, frame, loadedPhotos, customTexts);

        setReady(true);

        return;
      }

      if (selectedFrame.id === 35) {
        renderPhotoDump(ctx, frame, loadedPhotos, config.slots, customTexts);

        setReady(true);

        return;
      }

      /* =================================================
         FRAME 15 & 16 - ENVELOPE
      ================================================= */

      if (selectedFrame.id === 15 || selectedFrame.id === 16) {
        renderEnvelope(ctx, frame, loadedPhotos);

        setReady(true);

        return;
      }
      if (selectedFrame.id === 21) {
        ctx.drawImage(frame, 0, 0, config.width, config.height);

        renderRibbonStamps(ctx, loadedPhotos);

        setReady(true);
        return;
      }

      if (selectedFrame.id === 27) {
        renderPhotoTray(ctx, frame, loadedPhotos);

        setReady(true);
        return;
      }

      // ==========================================
      // FRAME 28 - SCRAPBOOK
      // ==========================================
      if (selectedFrame.id === 28) {
        renderScrapbook(ctx, frame, loadedPhotos, config.slots);

        setReady(true);
        return;
      }

      /* =========================================
   FRAME 29 - CAFE MEMORIES
========================================= */

      if (selectedFrame.id === 29) {
        await renderCafeMemories(ctx, frame, loadedPhotos, config.slots);

        setReady(true);
        return;
      }

      if (Number(selectedFrame.id) === 31) {
        const starImage = new Image();

        starImage.onload = () => {
          drawDenimStar(ctx, starImage);
        };

        starImage.src = "/frames/bintang31.png";
      }

      /* =================================================
         FRAME NORMAL
      ================================================= */

      ctx.drawImage(frame, 0, 0, config.width, config.height);

      loadedPhotos.forEach((photo, index) => {
        const slot = config.slots?.[index];

        if (!slot) {
          return;
        }

        drawCover(ctx, photo, slot.x, slot.y, slot.width, slot.height);
      });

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
    if (!selectedFrame || !photos?.length) {
      return;
    }

    const timer = setTimeout(() => {
      createResult();
    }, 120);

    return () => clearTimeout(timer);
  }, [selectedFrame, photos, selectedFilter, customTexts]);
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
