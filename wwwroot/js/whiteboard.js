let canvas;
let context;
let resizeObserver;
let strokes = [];
let redoStrokes = [];
let activeStroke = null;
let options = { tool: "pen", color: "#1F2937", size: 5 };
let pixelRatio = 1;
let canvasWidth = 0;
let canvasHeight = 0;
let listeners = [];

export function initialize(canvasElement) {
    if (canvas) dispose();

    canvas = canvasElement;
    context = canvas.getContext("2d", { willReadFrequently: false });

    const onPointerDown = (event) => {
        if (!canvas || event.button !== 0 && event.pointerType === "mouse") return;
        event.preventDefault();
        canvas.setPointerCapture(event.pointerId);
        const point = getPoint(event);
        activeStroke = {
            tool: options.tool,
            color: options.color,
            size: options.size,
            points: [point]
        };
        drawDot(point, activeStroke);
    };

    const onPointerMove = (event) => {
        if (!activeStroke || !canvas) return;
        event.preventDefault();
        const point = getPoint(event);
        activeStroke.points.push(point);
        drawSegment(activeStroke.points[activeStroke.points.length - 2], point, activeStroke);
    };

    const finishStroke = (event) => {
        if (!activeStroke) return;
        if (canvas && canvas.hasPointerCapture(event.pointerId)) {
            canvas.releasePointerCapture(event.pointerId);
        }
        strokes.push(activeStroke);
        activeStroke = null;
        redoStrokes = [];
    };

    const onContextMenu = (event) => event.preventDefault();
    const onKeyDown = (event) => {
        if (!(event.ctrlKey || event.metaKey)) return;
        const target = event.target;
        if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;

        const key = event.key.toLowerCase();
        if (key === "z" && event.shiftKey || key === "y") {
            event.preventDefault();
            redo();
        } else if (key === "z") {
            event.preventDefault();
            undo();
        } else if (key === "s") {
            event.preventDefault();
            exportPng();
        }
    };

    addListener(document, "keydown", onKeyDown);
    addListener(canvas, "pointerdown", onPointerDown);
    addListener(canvas, "pointermove", onPointerMove);
    addListener(canvas, "pointerup", finishStroke);
    addListener(canvas, "pointercancel", finishStroke);
    addListener(canvas, "lostpointercapture", finishStroke);
    addListener(canvas, "contextmenu", onContextMenu);

    resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);
    resizeCanvas();
}

export function setOptions(tool, color, size) {
    options = { tool, color, size: Math.max(1, Math.min(40, Number(size) || 1)) };
    if (canvas) canvas.style.cursor = tool === "eraser" ? "cell" : "crosshair";
}

export function undo() {
    if (activeStroke) {
        activeStroke = null;
        redraw();
    }
    if (!strokes.length) return;
    redoStrokes.push(strokes.pop());
    redraw();
}

export function redo() {
    if (!redoStrokes.length) return;
    strokes.push(redoStrokes.pop());
    redraw();
}

export function clearBoard() {
    activeStroke = null;
    strokes = [];
    redoStrokes = [];
    clearCanvas();
}

export function exportPng() {
    if (!canvas) return;
    // Composite the transparent drawing layer onto white so exported PNGs
    // look like a normal whiteboard in every image viewer.
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const exportContext = exportCanvas.getContext("2d");
    exportContext.fillStyle = "#ffffff";
    exportContext.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    exportContext.drawImage(canvas, 0, 0);

    const link = document.createElement("a");
    link.download = "whiteboard.png";
    link.href = exportCanvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    link.remove();
}

export function dispose() {
    if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
    }
    for (const [element, name, handler] of listeners) {
        element.removeEventListener(name, handler);
    }
    listeners = [];
    canvas = null;
    context = null;
    activeStroke = null;
}

function addListener(element, name, handler) {
    element.addEventListener(name, handler, { passive: false });
    listeners.push([element, name, handler]);
}

function getPoint(event) {
    const bounds = canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

function resizeCanvas() {
    if (!canvas || !context) return;
    const bounds = canvas.getBoundingClientRect();
    pixelRatio = Math.max(1, window.devicePixelRatio || 1);
    canvasWidth = bounds.width;
    canvasHeight = bounds.height;
    const newWidth = Math.round(bounds.width * pixelRatio);
    const newHeight = Math.round(bounds.height * pixelRatio);

    if (canvas.width !== newWidth || canvas.height !== newHeight) {
        canvas.width = newWidth;
        canvas.height = newHeight;
        context = canvas.getContext("2d");
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        redraw();
    }
}

function clearCanvas() {
    if (!context) return;
    context.save();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.restore();
}

function redraw() {
    if (!context) return;
    clearCanvas();
    context.save();
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    for (const stroke of strokes) {
        drawWholeStroke(stroke);
    }
    context.restore();
}

function configureStroke(stroke) {
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = stroke.size;
    context.globalCompositeOperation = stroke.tool === "eraser" ? "destination-out" : "source-over";

    if (stroke.tool === "highlighter") {
        context.globalAlpha = 0.28;
        context.strokeStyle = stroke.color;
        context.fillStyle = stroke.color;
        context.lineWidth = stroke.size * 2.4;
    } else if (stroke.tool === "marker") {
        context.globalAlpha = 0.72;
        context.strokeStyle = stroke.color;
        context.fillStyle = stroke.color;
        context.lineWidth = stroke.size * 1.6;
    } else if (stroke.tool === "eraser") {
        context.globalAlpha = 1;
        context.strokeStyle = "rgba(0,0,0,1)";
        context.fillStyle = "rgba(0,0,0,1)";
    } else {
        context.globalAlpha = 1;
        context.strokeStyle = stroke.color;
        context.fillStyle = stroke.color;
    }
}

function drawDot(point, stroke) {
    context.save();
    configureStroke(stroke);
    const radius = context.lineWidth / 2;
    context.beginPath();
    context.arc(point.x, point.y, Math.max(radius, 0.5), 0, Math.PI * 2);
    context.fill();
    context.restore();
}

function drawSegment(from, to, stroke) {
    context.save();
    configureStroke(stroke);
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
    context.restore();
}

function drawWholeStroke(stroke) {
    if (!stroke.points.length) return;
    if (stroke.points.length === 1) {
        drawDot(stroke.points[0], stroke);
        return;
    }

    context.save();
    configureStroke(stroke);
    context.beginPath();
    context.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (let index = 1; index < stroke.points.length; index++) {
        const point = stroke.points[index];
        context.lineTo(point.x, point.y);
    }
    context.stroke();
    context.restore();
}
