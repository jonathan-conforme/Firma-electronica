import React, { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { toast } from '@/Utils/sweetAlert';
import PdfSignaturePicker from '@/Components/PdfSignaturePicker';
import { createPortal } from 'react-dom';

// Componentes shadcn/ui
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Separator } from '@/Components/ui/separator';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/Components/ui/table';

// Iconos corporativos (lucide-react)
import {
    FileSignature,
    FileCheck2,
    ShieldCheck,
    Clock,
    Download,
    UploadCloud,
    Lock,
    Eye,
    EyeOff,
    Building2,
    KeyRound,
    Loader2,
    FileText,
    Move,
    ArrowRight,
    ArrowLeft,
    X,
    AlertCircle,
} from 'lucide-react';

export default function Index({ documents = [], certificates = [] }) {
    const [pdfPreview, setPdfPreview] = useState(null);
    const [openSetupModal, setOpenSetupModal] = useState(false);
    const [openStudio, setOpenStudio] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [stepError, setStepError] = useState('');

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        document: null,
        certificate_id: certificates[0]?.id || '',
        password: '',
        page: 1,
        x: 120,
        y: 230,
        scale: 1,
        stamps: [{ page: 1, x: 120, y: 230, width: 68, height: 22, scale: 1 }],
        reason: '',
    });

    // Liberar memoria URL al desmontar o cambiar archivo
    useEffect(() => {
        return () => {
            if (pdfPreview) URL.revokeObjectURL(pdfPreview);
        };
    }, [pdfPreview]);

    // Bloquear scroll del documento principal mientras el estudio está abierto
    useEffect(() => {
        if (openStudio) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [openStudio]);

    const selectedCert = certificates.find((c) => String(c.id) === String(data.certificate_id));
    const legalSignerName =
        selectedCert?.subject?.CN || selectedCert?.name || 'NOMBRE DEL FIRMANTE';

    const handleOpenNewSigning = () => {
        clearErrors();
        setStepError('');
        setOpenSetupModal(true);
    };

    const handleCancelAll = () => {
        setOpenSetupModal(false);
        setOpenStudio(false);
        setStepError('');
        setShowPassword(false);
        reset('document', 'password', 'reason');
        if (pdfPreview) {
            URL.revokeObjectURL(pdfPreview);
            setPdfPreview(null);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        setStepError('');
        if (file) {
            setData('document', file);
            if (pdfPreview) URL.revokeObjectURL(pdfPreview);
            setPdfPreview(URL.createObjectURL(file));
        } else {
            setData('document', null);
            setPdfPreview(null);
        }
    };

    // Paso 1 -> Paso 2 (Abrir PDF a pantalla completa)
    const handleProceedToStudio = (e) => {
        e.preventDefault();
        setStepError('');

        if (!data.certificate_id) {
            setStepError('Selecciona el certificado digital con el que vas a firmar.');
            return;
        }
        if (!data.password || data.password.trim() === '') {
            setStepError('Ingresa la contraseña del certificado para continuar.');
            return;
        }
        if (!data.document || !pdfPreview) {
            setStepError('Selecciona el documento PDF que deseas firmar.');
            return;
        }

        setOpenSetupModal(false);
        setOpenStudio(true);
    };

    // Volver del estudio a pantalla completa al modal de credenciales
    const handleBackToSetup = () => {
        setOpenStudio(false);
        setOpenSetupModal(true);
    };

    const handleStampsChange = (stampsList) => {
        const primary = stampsList[0] || { page: 1, x: 120, y: 230, scale: 1 };
        setData((prev) => ({
            ...prev,
            page: primary.page,
            x: primary.x,
            y: primary.y,
            scale: primary.scale,
            stamps: stampsList,
        }));
    };

    const submit = (e) => {
        e.preventDefault();

        post(route('documents.store'), {
            forceFormData: true,
            onSuccess: () => {
                handleCancelAll();
                toast.success('Documento firmado con éxito.');
            },
            onError: (err) => {
                if (err.password || err.signature || err.certificate_id) {
                    setOpenStudio(false);
                    setOpenSetupModal(true);
                }
                toast.error(err.signature || err.password || 'Ocurrió un error al firmar el documento.');
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Firmar Documentos" />

            <div className="py-8">
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
                    {/* Encabezado Corporativo */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-card border rounded-xl p-6 shadow-sm">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                                    <FileSignature className="h-6 w-6" />
                                </div>
                                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                    Firma Electrónica de Documentos
                                </h1>
                            </div>
                            <p className="text-sm text-muted-foreground pl-12">
                                Selecciona tu firma, abre el documento a pantalla completa y ubica tu sello exactamente donde necesites.
                            </p>
                        </div>

                        <Button size="lg" onClick={handleOpenNewSigning} className="gap-2 shadow-sm shrink-0">
                            <FileSignature className="h-4 w-4" />
                            Firmar Nuevo Documento
                        </Button>
                    </div>

                    {/* PASO 1: Modal Compacto de Credenciales y Selección de PDF */}
                    <Dialog open={openSetupModal} onOpenChange={(open) => !open && handleCancelAll()}>
                        <DialogContent className="max-w-xl">
                            <DialogHeader>
                                <div className="flex items-center justify-between gap-2 pr-6">
                                    <DialogTitle className="flex items-center gap-2 text-xl">
                                        <KeyRound className="h-5 w-5 text-primary" />
                                        Preparar Firma Electrónica
                                    </DialogTitle>
                                    <Badge variant="secondary">Paso 1 de 2</Badge>
                                </div>
                                <DialogDescription>
                                    Elige tu certificado, ingresa su clave y carga el PDF. En el siguiente paso se abrirá el documento completo para mover la firma.
                                </DialogDescription>
                            </DialogHeader>

                            <Separator />

                            <form onSubmit={handleProceedToStudio} autoComplete="off" className="space-y-4 pt-1">
                                {(stepError || errors.signature) && (
                                    <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                                        <span className="font-medium">{stepError || errors.signature}</span>
                                    </div>
                                )}

                                {/* 1. Certificado */}
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                        <ShieldCheck className="h-4 w-4 text-primary" />
                                        Certificado Digital (.p12 / .pfx)
                                    </label>
                                    <select
                                        value={data.certificate_id}
                                        onChange={(e) => {
                                            setStepError('');
                                            setData('certificate_id', e.target.value);
                                        }}
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                        required
                                    >
                                        <option value="">Selecciona un certificado</option>
                                        {certificates.map((cert) => (
                                            <option key={cert.id} value={cert.id}>
                                                {cert.name} {cert.subject?.CN ? `(${cert.subject.CN})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.certificate_id && (
                                        <p className="text-xs font-medium text-destructive">{errors.certificate_id}</p>
                                    )}
                                </div>

                                {/* 2. Contraseña del certificado */}
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                        <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                                        Contraseña del certificado
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            autoComplete="new-password"
                                            placeholder="Ingresa la contraseña de tu firma"
                                            value={data.password}
                                            onChange={(e) => {
                                                setStepError('');
                                                setData('password', e.target.value);
                                            }}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pr-10 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                                            tabIndex={-1}
                                        >
                                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                    {errors.password && (
                                        <p className="text-xs font-medium text-destructive">{errors.password}</p>
                                    )}
                                </div>

                                {/* 3. Documento PDF */}
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                        <UploadCloud className="h-4 w-4 text-secondary" />
                                        Documento PDF a firmar
                                    </label>
                                    <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3.5 transition-colors hover:bg-muted/50">
                                        <input
                                            type="file"
                                            accept=".pdf"
                                            onChange={handleFileChange}
                                            className="block w-full text-sm text-muted-foreground file:mr-4 file:py-1.5 file:px-3.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
                                            required={!data.document}
                                        />
                                        {data.document && (
                                            <p className="mt-2 text-xs text-primary font-medium flex items-center gap-1.5 truncate">
                                                <FileText className="h-3.5 w-3.5 shrink-0" />
                                                Archivo listo: {data.document.name}
                                            </p>
                                        )}
                                    </div>
                                    {errors.document && (
                                        <p className="text-xs font-medium text-destructive">{errors.document}</p>
                                    )}
                                </div>

                                {/* 4. Razón / Motivo opcional */}
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                        <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                                        Razón o Motivo (Opcional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Ej: Aprobación de contrato / Informe técnico"
                                        value={data.reason}
                                        onChange={(e) => setData('reason', e.target.value)}
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                    />
                                </div>

                                <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t">
                                    <Button type="button" variant="outline" onClick={handleCancelAll}>
                                        Cancelar
                                    </Button>
                                    <Button type="submit" className="gap-2">
                                        Abrir PDF y ubicar firma
                                        <ArrowRight className="h-4 w-4" />
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>

                    {/* PASO 2: ESTUDIO DE FIRMA A PANTALLA COMPLETA (Portal sobre document.body) */}
                    {openStudio &&
                        pdfPreview &&
                        createPortal(
                            <div className="fixed inset-0 z-[100] flex flex-col bg-background">
                                {/* Barra Superior Fija */}
                                <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-card px-4 sm:px-6 py-3 shadow-sm shrink-0">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={handleBackToSetup}
                                            disabled={processing}
                                            className="gap-1.5 shrink-0"
                                        >
                                            <ArrowLeft className="h-4 w-4" />
                                            Cambiar datos
                                        </Button>

                                        <Separator orientation="vertical" className="h-6 hidden sm:block" />

                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <Badge variant="default" className="text-[11px] shrink-0">
                                                    Paso 2 de 2
                                                </Badge>
                                                <h2 className="text-sm sm:text-base font-semibold text-foreground truncate">
                                                    {data.document?.name}
                                                </h2>
                                            </div>
                                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                                                Firmante: <strong className="text-foreground">{legalSignerName}</strong>
                                            </p>
                                        </div>
                                    </div>

                                    {/* Indicador de Coordenadas + Acción Final */}
                                    <div className="flex items-center gap-2.5 ml-auto">
                                        <Badge variant="secondary" className="hidden md:inline-flex items-center gap-1.5 py-1 px-2.5 text-xs">
                                            <Move className="h-3.5 w-3.5 text-primary" />
                                            Pág. {data.page} · X:{Math.round(data.x)} Y:{Math.round(data.y)} · {Math.round(data.width)}×{Math.round(data.height)} mm
                                        </Badge>

                                        <Button
                                            type="button"
                                            onClick={submit}
                                            disabled={processing}
                                            className="gap-2 shadow-sm"
                                        >
                                            {processing ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                    Estampando firma...
                                                </>
                                            ) : (
                                                <>
                                                    <FileSignature className="h-4 w-4" />
                                                    Estampar Firma y Finalizar
                                                </>
                                            )}
                                        </Button>

                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={handleCancelAll}
                                            disabled={processing}
                                            title="Cerrar estudio de firma"
                                        >
                                            <X className="h-5 w-5" />
                                        </Button>
                                    </div>
                                </header>

                                {/* Cinta de Instrucción Rápida */}
                                <div className="bg-primary/5 border-b border-primary/15 px-4 py-2 text-center text-xs text-foreground flex items-center justify-center gap-2 shrink-0">
                                    <Move className="h-3.5 w-3.5 text-primary shrink-0" />
                                    <span>
                                        Arrastra el recuadro de la firma electrónica o haz clic en cualquier zona de la página para ubicarla.
                                    </span>
                                </div>

                                {/* Área Central: PDF Completo sin restricciones de ancho */}
                                <main className="flex-1 overflow-y-auto bg-muted/40 p-4 sm:p-6">
                                    <div className="mx-auto max-w-5xl rounded-xl border bg-background p-3 sm:p-5 shadow-md">
                                        <PdfSignaturePicker
        file={pdfPreview}
        signerName={legalSignerName}
        onStampsChange={handleStampsChange}
    />
                                    </div>
                                </main>
                            </div>,
                            document.body
                        )}

                    {/* Paneles de Resumen (KPIs) */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Documentos Firmados
                                </CardTitle>
                                <FileCheck2 className="h-4 w-4 text-primary" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-foreground">{documents.length}</div>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Archivos validados criptográficamente
                                </p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Certificados Disponibles
                                </CardTitle>
                                <ShieldCheck className="h-4 w-4 text-secondary" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-foreground">{certificates.length}</div>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Firmas electrónicas listas para usar
                                </p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Última Actividad
                                </CardTitle>
                                <Clock className="h-4 w-4 text-primary" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-lg font-semibold text-foreground truncate">
                                    {documents[0]?.signed_at
                                        ? new Date(documents[0].signed_at).toLocaleDateString()
                                        : 'Sin registros'}
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">
                                    {documents[0]?.signed_at
                                        ? new Date(documents[0].signed_at).toLocaleTimeString([], {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })
                                        : 'Aún no has firmado documentos'}
                                </p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Panel Principal: Historial de Documentos */}
                    <Card className="shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-lg">Historial de Documentos Firmados</CardTitle>
                            <CardDescription>
                                Consulta y descarga tus documentos procesados con validez legal.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {documents.length === 0 ? (
                                <div className="flex flex-col items-center justify-center text-center py-12 px-4 border border-dashed rounded-lg bg-muted/20">
                                    <div className="p-3 rounded-full bg-primary/10 text-primary mb-3">
                                        <FileText className="h-8 w-8" />
                                    </div>
                                    <h3 className="text-base font-semibold text-foreground">
                                        No hay documentos firmados aún
                                    </h3>
                                    <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-4">
                                        Sube tu primer archivo PDF y estampa tu firma electrónica en segundos.
                                    </p>
                                    <Button variant="outline" onClick={handleOpenNewSigning} className="gap-2">
                                        <FileSignature className="h-4 w-4" />
                                        Comenzar a firmar
                                    </Button>
                                </div>
                            ) : (
                                <div className="rounded-md border overflow-hidden">
                                    <Table>
                                        <TableHeader className="bg-muted/40">
                                            <TableRow>
                                                <TableHead>Documento</TableHead>
                                                <TableHead>Certificado Utilizado</TableHead>
                                                <TableHead>Fecha y Hora</TableHead>
                                                <TableHead>Estado</TableHead>
                                                <TableHead className="text-right">Acciones</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {documents.map((doc) => (
                                                <TableRow key={doc.id}>
                                                    <TableCell className="font-medium">
                                                        <div className="flex items-center gap-2.5">
                                                            <FileText className="h-4 w-4 text-primary shrink-0" />
                                                            <span className="truncate max-w-xs sm:max-w-md" title={doc.name}>
                                                                {doc.name}
                                                            </span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-sm text-muted-foreground">
                                                        {doc.certificate?.name || 'Certificado'}
                                                    </TableCell>
                                                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                                                        {new Date(doc.signed_at).toLocaleString()}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="secondary" className="gap-1">
                                                            <ShieldCheck className="h-3 w-3" />
                                                            Firmado
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Button variant="outline" size="sm" asChild className="gap-1.5">
                                                            <a href={route('documents.download', { document: doc.id, type: 'signed' })}>
                                                                <Download className="h-3.5 w-3.5" />
                                                                Descargar PDF
                                                            </a>
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
