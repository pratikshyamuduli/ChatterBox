import { useEffect, useRef, useState } from "react";
import { Box, Button, Slider, Stack, Typography } from "@mui/material";

const VIEW = 260; // size of the square on screen
const OUTPUT = 640; // size of the saved photo
const KEY_STEP = 10;

const clamp = (value, limit) => Math.min(limit, Math.max(-limit, value));

// Move and zoom a photo behind a square. Only the part inside the square is kept.
export default function PhotoCropper({ file, onCancel, onDone, onError }) {
  const imageRef = useRef(null);
  const drag = useRef(null);
  const [url, setUrl] = useState("");
  const [natural, setNatural] = useState(null); // the photo's real size
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 }); // how far the photo's centre is from the square's centre

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  // At zoom 1 the shorter side exactly fills the square, so there are never empty edges.
  const scale = natural ? (VIEW / Math.min(natural.width, natural.height)) * zoom : 1;
  const width = natural ? natural.width * scale : VIEW;
  const height = natural ? natural.height * scale : VIEW;
  const x = clamp(offset.x, (width - VIEW) / 2);
  const y = clamp(offset.y, (height - VIEW) / 2);

  function onPointerDown(event) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX - x, y: event.clientY - y };
  }
  function onPointerMove(event) {
    if (drag.current) setOffset({ x: event.clientX - drag.current.x, y: event.clientY - drag.current.y });
  }
  const stopDrag = () => (drag.current = null);

  function onKeyDown(event) {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!move) return;
    event.preventDefault();
    setOffset({ x: x + move[0] * KEY_STEP, y: y + move[1] * KEY_STEP });
  }

  function crop() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = OUTPUT;
    const context = canvas.getContext("2d");
    context.fillStyle = "#FFFFFF"; // transparent photos would turn black in a JPG
    context.fillRect(0, 0, OUTPUT, OUTPUT);
    // Translate the square on the screen back to a square in the real photo.
    const side = VIEW / scale;
    const left = (width / 2 - VIEW / 2 - x) / scale;
    const top = (height / 2 - VIEW / 2 - y) / scale;
    context.drawImage(imageRef.current, left, top, side, side, 0, 0, OUTPUT, OUTPUT);
    canvas.toBlob((blob) => (blob ? onDone(blob) : onError()), "image/jpeg", 0.9);
  }

  return (
    <Stack spacing={2} sx={{ p: 2, alignItems: "center", overflowY: "auto" }}>
      <Typography color="textSecondary">Drag to move, and use the slider to zoom.</Typography>
      <Box
        data-testid="cropper"
        role="group"
        aria-label="Photo position. Use the arrow keys to move the photo."
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onKeyDown={onKeyDown}
        sx={{ position: "relative", flexShrink: 0, width: VIEW, height: VIEW, overflow: "hidden", borderRadius: "16px", bgcolor: "action.hover", cursor: "grab", touchAction: "none" }}
      >
        {url && (
          <img
            ref={imageRef}
            src={url}
            alt="Your new profile photo"
            draggable={false}
            onLoad={({ target }) => setNatural({ width: target.naturalWidth, height: target.naturalHeight })}
            onError={onError}
            style={{ position: "absolute", left: "50%", top: "50%", width, height, maxWidth: "none", transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`, visibility: natural ? "visible" : "hidden" }}
          />
        )}
        {/* Shows how the photo will look as a circle */}
        <Box sx={{ position: "absolute", inset: 0, borderRadius: "50%", boxShadow: "0 0 0 200px rgba(23, 19, 9, 0.5)", pointerEvents: "none" }} />
      </Box>
      <Slider aria-label="Zoom" color="secondary" min={1} max={3} step={0.01} value={zoom} onChange={(event, value) => setZoom(value)} sx={{ width: VIEW }} />
      <Stack direction="row" spacing={1} sx={{ width: "100%", justifyContent: "flex-end" }}>
        <Button color="secondary" onClick={onCancel}>Cancel</Button>
        <Button variant="contained" onClick={crop} disabled={!natural}>Use photo</Button>
      </Stack>
    </Stack>
  );
}
