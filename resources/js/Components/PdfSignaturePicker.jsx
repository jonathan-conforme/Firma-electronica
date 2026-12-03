import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
    ChevronLeft,
    ChevronRight,
    ChevronsRight,
    ZoomIn,
    ZoomOut,
    Move,
    Maximize2,
    Plus,
    Trash2,
} from 'lucide-react';
import { Button } from '@/Components/ui/button';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

const BASE_WIDTH_MM = 68;
const BASE_HEIGHT_MM = 22;
const MIN_STAMP_SCALE = 0.66; // Mínimo técnico: QR >= 12x12 mm (45x15 mm total)
const MAX_STAMP_SCALE = 1.35;

const SIZE_PRESETS = [
    { label: 'Compacta', dims: '45×15 mm', value: 0.66 },
    { label: 'Estándar', dims: '68×22 mm', value: 1.0 },
    { label: 'Amplia', dims: '82×26 mm', value: 1.2 },
];

function computeStampMetrics(xPct, yPct, scale, pageDimsMm) {
    const width = +(BASE_WIDTH_MM * scale).toFixed(1);
    const height = +(BASE_HEIGHT_MM * scale).toFixed(1);
    const maxX = Math.max(0, pageDimsMm.width - width);
    const maxY = Math.max(0, pageDimsMm.height - height);

    const x = Math.min(maxX, Math.max(0, Math.round((xPct / 100) * pageDimsMm.width)));
    const y = Math.min(maxY, Math.max(0, Math.round((yPct / 100) * pageDimsMm.height)));

    return { x, y, width, height, scale };
}

export default function PdfSignaturePicker({
    file,
    signerName = 'NOMBRE DEL FIRMANTE',
    onStampsChange,
}) {
    const [pdfDoc, setPdfDoc] = useState(null);
    const [numPages, setNumPages] = useState(1);
    const [currentPage, setCurrentPage] = useState(1);
    const [scale, setScale] = useState(1.15);
    const [loading, setLoading] = useState(true);
    const [pageDimsMm, setPageDimsMm] = useState({ width: 210, height: 297 });

    // Lista de sellos distribuidos en el documento
    const [stamps, setStamps] = useState(() => {
        const initial = computeStampMetrics(58, 78, 1.0, { width: 210, height: 297 });
        return [{ id: 1, page: 1, xPct: 58, yPct: 78, ...initial }];
    });
    const [selectedId, setSelectedId] = useState(1);
    const [interactionMode, setInteractionMode] = useState(null); // 'drag' | 'resize' | null

    const canvasRef = useRef(null);
    const pageContainerRef = useRef(null);
    const dragOffsetRef = useRef({ x: 0, y: 0 });
    const resizeStartRef = useRef({ x: 0, startScale: 1 });
    const renderTaskRef = useRef(null);
    const nextIdRef = useRef(2);

    const formattedDate = new Intl.DateTimeFormat('es-EC', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date());

    // 1. Cargar documento PDF
    useEffect(() => {
        if (!file) return;

        let cancelled = false;
        setLoading(true);

        const loadingTask = pdfjsLib.getDocument(file);

        loadingTask.promise
            .then((doc) => {
                if (cancelled) return;
                setPdfDoc(doc);
                setNumPages(doc.numPages);
                setCurrentPage(1);
                setLoading(false);
            })
            .catch((err) => {
                if (!cancelled) {
                    console.error('Error cargando PDF:', err);
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
            loadingTask.destroy?.();
        };
    }, [file]);

    // 2. Renderizar página activa
    useEffect(() => {
        if (!pdfDoc || !canvasRef.current) return;

        let isCancelled = false;

        const renderPage = async () => {
            try {
                if (renderTaskRef.current) {
                    renderTaskRef.current.cancel();
                }

                const page = await pdfDoc.getPage(currentPage);
                if (isCancelled) return;

                const viewport = page.getViewport({ scale });
                const canvas = canvasRef.current;
                if (!canvas) return;

                const context = canvas.getContext('2d');
                const outputScale = window.devicePixelRatio || 1;

                canvas.width = Math.floor(viewport.width * outputScale);
                canvas.height = Math.floor(viewport.height * outputScale);
                canvas.style.width = `${Math.floor(viewport.width)}px`;
                canvas.style.height = `${Math.floor(viewport.height)}px`;

                const baseViewport = page.getViewport({ scale: 1 });
                const widthMm = Math.round((baseViewport.width * 25.4) / 72) || 210;
                const heightMm = Math.round((baseViewport.height * 25.4) / 72) || 297;
                setPageDimsMm({ width: widthMm, height: heightMm });

                const transform =
                    outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null;

                const renderTask = page.render({
                    canvasContext: context,
                    transform,
                    viewport,
                });

                renderTaskRef.current = renderTask;
                await renderTask.promise;
            } catch (err) {
                if (err?.name !== 'RenderingCancelledException') {
                    console.error('Error renderizando página:', err);
                }
            }
        };

        renderPage();

        return () => {
            isCancelled = true;
            renderTaskRef.current?.cancel();
        };
    }, [pdfDoc, currentPage, scale]);

    // 3. Emitir arreglo limpio de sellos al formulario padre
    useEffect(() => {
        if (!onStampsChange) return;
        onStampsChange(
            stamps.map(({ page, x, y, width, height, scale: s }) => ({
                page,
                x,
                y,
                width,
                height,
                scale: s,
            }))
        );
    }, [stamps, onStampsChange]);

    // Al cambiar de página, seleccionar automáticamente el primer sello de esa hoja si existe
    const goToPage = (targetPage) => {
        setCurrentPage(targetPage);
        const firstOnPage = stamps.find((s) => s.page === targetPage);
        if (firstOnPage) {
            setSelectedId(firstOnPage.id);
        }
    };

    const selectedStamp = stamps.find((s) => s.id === selectedId) || stamps[0];
    const currentPageStamps = stamps.filter((s) => s.page === currentPage);

    // 4. Agregar un nuevo sello en la página actual
    const handleAddStamp = () => {
        const inheritedScale = selectedStamp?.scale ?? 1.0;
        const offsetIndex = currentPageStamps.length % 4;
        const xPct = Math.min(62, 15 + offsetIndex * 14);
        const yPct = Math.min(82, 20 + offsetIndex * 16);

        const metrics = computeStampMetrics(xPct, yPct, inheritedScale, pageDimsMm);
        const newId = nextIdRef.current++;

        setStamps((prev) => [
            ...prev,
            { id: newId, page: currentPage, xPct, yPct, ...metrics },
        ]);
        setSelectedId(newId);
    };

    // 5. Eliminar un sello (siempre conservando al menos 1)
    const handleRemoveStamp = (idToRemove) => {
        if (stamps.length <= 1) return;
        setStamps((prev) => {
            const remaining = prev.filter((s) => s.id !== idToRemove);
            if (selectedId === idToRemove && remaining.length > 0) {
                setSelectedId(remaining[remaining.length - 1].id);
            }
            return remaining;
        });
    };

    // 6. Cambiar tamaño del sello activo
    const applyStampScale = useCallback(
        (targetId, nextScale) => {
            const clampedScale = Math.min(
                MAX_STAMP_SCALE,
                Math.max(MIN_STAMP_SCALE, +nextScale.toFixed(2))
            );

            setStamps((prev) =>
                prev.map((s) => {
                    if (s.id !== targetId) return s;

                    const nextWidthPct = ((BASE_WIDTH_MM * clampedScale) / pageDimsMm.width) * 100;
                    const nextHeightPct = ((BASE_HEIGHT_MM * clampedScale) / pageDimsMm.height) * 100;

                    const clampedXPct = Math.min(Math.max(0, 100 - nextWidthPct), s.xPct);
                    const clampedYPct = Math.min(Math.max(0, 100 - nextHeightPct), s.yPct);
                    const metrics = computeStampMetrics(
                        clampedXPct,
                        clampedYPct,
                        clampedScale,
                        pageDimsMm
                    );

                    return {
                        ...s,
                        xPct: clampedXPct,
                        yPct: clampedYPct,
                        ...metrics,
                    };
                })
            );
        },
        [pageDimsMm]
    );

    // 7. Arrastre individual de cada sello
    const handleStampPointerDown = (e, stamp) => {
        if (interactionMode === 'resize') return;
        e.stopPropagation();
        e.preventDefault();

        setSelectedId(stamp.id);

        const rect = e.currentTarget.getBoundingClientRect();
        dragOffsetRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };

        setInteractionMode('drag');
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handleStampPointerMove = (e, stamp) => {
        if (interactionMode !== 'drag' || selectedId !== stamp.id || !pageContainerRef.current) {
            return;
        }

        const containerRect = pageContainerRef.current.getBoundingClientRect();
        const stampRect = e.currentTarget.getBoundingClientRect();

        const maxLeftPx = Math.max(0, containerRect.width - stampRect.width);
        const maxTopPx = Math.max(0, containerRect.height - stampRect.height);

        const rawLeftPx = e.clientX - containerRect.left - dragOffsetRef.current.x;
        const rawTopPx = e.clientY - containerRect.top - dragOffsetRef.current.y;

        const nextXPct = (Math.min(maxLeftPx, Math.max(0, rawLeftPx)) / containerRect.width) * 100;
        const nextYPct = (Math.min(maxTopPx, Math.max(0, rawTopPx)) / containerRect.height) * 100;
        const metrics = computeStampMetrics(nextXPct, nextYPct, stamp.scale, pageDimsMm);

        setStamps((prev) =>
            prev.map((item) =>
                item.id === stamp.id
                    ? { ...item, xPct: nextXPct, yPct: nextYPct, ...metrics }
                    : item
            )
        );
    };

    const handleStampPointerUp = (e) => {
        if (interactionMode !== 'drag') return;
        setInteractionMode(null);
        e.currentTarget.releasePointerCapture?.(e.pointerId);
    };

    // 8. Redimensionado desde la esquina inferior derecha
    const handleResizePointerDown = (e, stamp) => {
        e.stopPropagation();
        e.preventDefault();
        setSelectedId(stamp.id);
        resizeStartRef.current = {
            x: e.clientX,
            startScale: stamp.scale,
        };
        setInteractionMode('resize');
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handleResizePointerMove = (e, stamp) => {
        if (interactionMode !== 'resize' || selectedId !== stamp.id || !pageContainerRef.current) {
            return;
        }
        e.stopPropagation();

        const containerRect = pageContainerRef.current.getBoundingClientRect();
        const baseWidthPx = (BASE_WIDTH_MM / pageDimsMm.width) * containerRect.width;
        const deltaX = e.clientX - resizeStartRef.current.x;

        applyStampScale(stamp.id, resizeStartRef.current.startScale + deltaX / baseWidthPx);
    };

    const handleResizePointerUp = (e) => {
        if (interactionMode !== 'resize') return;
        e.stopPropagation();
        setInteractionMode(null);
        e.currentTarget.releasePointerCapture?.(e.pointerId);
    };

    // 9. Clic directo en la hoja: mueve el sello activo si está en esta página, o crea uno nuevo
    const handlePageClick = (e) => {
        if (interactionMode || !pageContainerRef.current) return;

        const containerRect = pageContainerRef.current.getBoundingClientRect();
        const activeOnThisPage = currentPageStamps.find((s) => s.id === selectedId) || currentPageStamps[0];

        const targetScale = activeOnThisPage?.scale ?? selectedStamp?.scale ?? 1.0;
        const widthPx = ((BASE_WIDTH_MM * targetScale) / pageDimsMm.width) * containerRect.width;
        const heightPx = ((BASE_HEIGHT_MM * targetScale) / pageDimsMm.height) * containerRect.height;

        const maxLeftPx = Math.max(0, containerRect.width - widthPx);
        const maxTopPx = Math.max(0, containerRect.height - heightPx);

        const targetLeftPx = e.clientX - containerRect.left - widthPx / 2;
        const targetTopPx = e.clientY - containerRect.top - heightPx / 2;

        const nextXPct = (Math.min(maxLeftPx, Math.max(0, targetLeftPx)) / containerRect.width) * 100;
        const nextYPct = (Math.min(maxTopPx, Math.max(0, targetTopPx)) / containerRect.height) * 100;
        const metrics = computeStampMetrics(nextXPct, nextYPct, targetScale, pageDimsMm);

        if (activeOnThisPage) {
            setSelectedId(activeOnThisPage.id);
            setStamps((prev) =>
                prev.map((item) =>
                    item.id === activeOnThisPage.id
                        ? { ...item, xPct: nextXPct, yPct: nextYPct, ...metrics }
                        : item
                )
            );
        } else {
            const newId = nextIdRef.current++;
            setStamps((prev) => [
                ...prev,
                { id: newId, page: currentPage, xPct: nextXPct, yPct: nextYPct, ...metrics },
            ]);
            setSelectedId(newId);
        }
    };

    // Resumen de páginas que tienen firmas asignadas
    const stampsByPage = stamps.reduce((acc, s) => {
        acc[s.page] = (acc[s.page] || 0) + 1;
        return acc;
    }, {});

    const activeStampForControls =
        currentPageStamps.find((s) => s.id === selectedId) || selectedStamp;

    return (
        <div className="flex flex-col items-center space-y-3 select-none">
            {/* Barra Principal de Herramientas */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 w-full max-w-5xl rounded-lg border bg-muted/40 px-3 py-2">
                {/* Paginación */}
                <div className="flex items-center gap-1.5">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={currentPage <= 1}
                        onClick={() => goToPage(Math.max(1, currentPage - 1))}
                        className="h-8 px-2.5"
                    >
                        <ChevronLeft className="h-4 w-4" />
                        Anterior
                    </Button>

                    <span className="px-2 text-xs sm:text-sm font-medium text-foreground">
                        Pág. <strong>{currentPage}</strong> / <strong>{numPages}</strong>
                    </span>

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={currentPage >= numPages}
                        onClick={() => goToPage(Math.min(numPages, currentPage + 1))}
                        className="h-8 px-2.5"
                    >
                        Siguiente
                        <ChevronRight className="h-4 w-4" />
                    </Button>

                    {numPages > 1 && currentPage < numPages && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => goToPage(numPages)}
                            className="h-8 px-2 text-xs text-primary"
                            title="Ir a la última página"
                        >
                            Última
                            <ChevronsRight className="h-3.5 w-3.5 ml-0.5" />
                        </Button>
                    )}
                </div>

                {/* Botón para agregar múltiples sellos + Tamaño del sello activo */}
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={handleAddStamp}
                        className="h-8 gap-1.5 font-medium border border-primary/20"
                    >
                        <Plus className="h-3.5 w-3.5 text-primary" />
                        Agregar firma aquí
                    </Button>

                    {activeStampForControls && (
                        <div className="flex items-center gap-1 rounded-md border bg-background p-1">
                            <span className="px-1.5 text-xs font-medium text-muted-foreground hidden sm:inline-flex items-center gap-1">
                                <Maximize2 className="h-3 w-3 text-primary" />
                                Tamaño:
                            </span>
                            {SIZE_PRESETS.map((preset) => {
                                const isSelected =
                                    Math.abs(activeStampForControls.scale - preset.value) < 0.04;
                                return (
                                    <button
                                        key={preset.label}
                                        type="button"
                                        onClick={() =>
                                            applyStampScale(activeStampForControls.id, preset.value)
                                        }
                                        title={`Dimensiones físicas: ${preset.dims}`}
                                        className={`px-2 py-0.5 rounded text-xs font-medium transition-colors ${
                                            isSelected
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                                        }`}
                                    >
                                        {preset.label}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Zoom */}
                <div className="flex items-center gap-1">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        disabled={scale <= 0.75}
                        onClick={() => setScale((s) => Math.max(0.75, +(s - 0.15).toFixed(2)))}
                        title="Alejar hoja"
                    >
                        <ZoomOut className="h-4 w-4" />
                    </Button>

                    <span className="w-11 text-center text-xs font-mono font-medium">
                        {Math.round((scale / 1.15) * 100)}%
                    </span>

                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        disabled={scale >= 1.9}
                        onClick={() => setScale((s) => Math.min(1.9, +(s + 0.15).toFixed(2)))}
                        title="Acercar hoja"
                    >
                        <ZoomIn className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Mapa rápido de firmas colocadas por página */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
                <span className="text-muted-foreground font-medium">
                    Total ubicadas: <strong className="text-foreground">{stamps.length}</strong>
                </span>
                <span className="text-muted-foreground">·</span>
                {Object.entries(stampsByPage)
                    .sort(([a], [b]) => Number(a) - Number(b))
                    .map(([pageNumber, count]) => {
                        const isCurrent = Number(pageNumber) === currentPage;
                        return (
                            <button
                                key={pageNumber}
                                type="button"
                                onClick={() => goToPage(Number(pageNumber))}
                                className={`px-2 py-0.5 rounded-full border text-[11px] font-medium transition-colors ${
                                    isCurrent
                                        ? 'bg-primary/15 border-primary text-primary'
                                        : 'bg-background hover:bg-muted text-muted-foreground'
                                }`}
                            >
                                Pág. {pageNumber} ({count})
                            </button>
                        );
                    })}
            </div>

            {/* Lienzo del PDF */}
            <div className="w-full overflow-x-auto flex justify-center py-2">
                <div
                    ref={pageContainerRef}
                    onClick={handlePageClick}
                    className="relative inline-block bg-white shadow-xl border border-border cursor-crosshair"
                >
                    {loading && (
                        <div className="w-[595px] h-[842px] flex items-center justify-center text-sm text-muted-foreground">
                            Cargando documento PDF...
                        </div>
                    )}

                    <canvas ref={canvasRef} className="block pointer-events-none" />

                    {/* Sellos de la página activa */}
                    {!loading &&
                        currentPageStamps.map((stamp, idx) => {
                            const isSelected = stamp.id === selectedId;
                            const stampWidthPct = (stamp.width / pageDimsMm.width) * 100;
                            const stampHeightPct = (stamp.height / pageDimsMm.height) * 100;

                            return (
                                <div
                                    key={stamp.id}
                                    onPointerDown={(e) => handleStampPointerDown(e, stamp)}
                                    onPointerMove={(e) => handleStampPointerMove(e, stamp)}
                                    onPointerUp={handleStampPointerUp}
                                    onPointerCancel={handleStampPointerUp}
                                    onClick={(e) => e.stopPropagation()}
                                    style={{
                                        left: `${stamp.xPct}%`,
                                        top: `${stamp.yPct}%`,
                                        width: `${stampWidthPct}%`,
                                        height: `${stampHeightPct}%`,
                                        touchAction: 'none',
                                    }}
                                    className={`group absolute flex items-center gap-1.5 rounded border-2 bg-white/95 px-1.5 py-0.5 shadow-lg transition-shadow ${
                                        isSelected
                                            ? 'z-30 border-blue-600 ring-4 ring-blue-500/20 cursor-grab'
                                            : 'z-20 border-slate-400/80 hover:border-blue-500 cursor-grab opacity-95'
                                    }`}
                                >
                                    {/* Etiqueta numérica del sello */}
                                    <span className="absolute -top-2.5 left-1.5 rounded bg-blue-600 px-1.5 py-0.2 text-[9px] font-bold text-white shadow-sm">
                                        #{idx + 1}
                                    </span>

                                    {/* Botón eliminar sello (si hay más de 1) */}
                                    {stamps.length > 1 && (
                                        <button
                                            type="button"
                                            onPointerDown={(e) => e.stopPropagation()}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleRemoveStamp(stamp.id);
                                            }}
                                            title="Quitar esta firma"
                                            className="absolute -top-2.5 -right-2.5 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow hover:scale-110 transition-transform"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </button>
                                    )}

                                    {/* QR cuadrado 1:1 */}
                                    <div className="h-[84%] aspect-square shrink-0 rounded-sm bg-slate-900 p-0.5 flex items-center justify-center">
                                        <svg
                                            viewBox="0 0 24 24"
                                            className="w-full h-full text-white fill-current"
                                        >
                                            <path d="M3 3h7v7H3V3zm2 2v3h3V5H5zm9-2h7v7h-7V3zm2 2v3h3V5h-3zM3 14h7v7H3v-7zm2 2v3h3v-3H5zm11-2h2v2h-2v-2zm-2 2h2v2h-2v-2zm4 0h3v2h-3v-2zm-4 3h2v2h-2v-2zm3 0h4v2h-4v-2z" />
                                        </svg>
                                    </div>

                                    {/* Textos */}
                                    <div className="min-w-0 flex-1 leading-tight overflow-hidden">
                                        <div
                                            style={{ fontSize: `${Math.max(6, 8.5 * stamp.scale)}px` }}
                                            className="text-slate-500 truncate"
                                        >
                                            Firmado electrónicamente por:
                                        </div>
                                        <div
                                            style={{ fontSize: `${Math.max(7, 10.5 * stamp.scale)}px` }}
                                            className="font-bold text-slate-900 uppercase truncate"
                                        >
                                            {signerName}
                                        </div>
                                        <div
                                            style={{ fontSize: `${Math.max(5.5, 7.5 * stamp.scale)}px` }}
                                            className="text-slate-500 truncate"
                                        >
                                            {formattedDate} · Validar con TuFirmaEC
                                        </div>
                                    </div>

                                    <Move className="h-3 w-3 text-blue-600 shrink-0 opacity-70" />

                                    {/* Tirador de esquina inferior derecha */}
                                    <div
                                        onPointerDown={(e) => handleResizePointerDown(e, stamp)}
                                        onPointerMove={(e) => handleResizePointerMove(e, stamp)}
                                        onPointerUp={handleResizePointerUp}
                                        onPointerCancel={handleResizePointerUp}
                                        title="Arrastra para redimensionar"
                                        className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-sm border border-white bg-blue-600 shadow cursor-nwse-resize hover:scale-125 transition-transform"
                                    />
                                </div>
                            );
                        })}
                </div>
            </div>

            <p className="text-xs text-muted-foreground text-center">
                Navega a cada página y pulsa <strong>"+ Agregar firma aquí"</strong> (o haz clic directo en la hoja) para estampar varias firmas en un mismo trámite.
            </p>
        </div>
    );
}
