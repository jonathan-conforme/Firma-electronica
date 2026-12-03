import React, { useState, useEffect, useRef } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';

// Componentes shadcn/ui
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';

// Iconos corporativos
import {
    FileCheck2,
    ShieldCheck,
    ShieldAlert,
    ShieldX,
    FileSearch,
    RotateCcw,
    Loader2,
    Lock,
    FolderOpen,
    CheckCircle2,
    XCircle,
    Fingerprint,
    FileText,
} from 'lucide-react';

/**
 * Componente reutilizable de la tabla estilo FirmaEC
 */
function CertificateResultTable({ details }) {
    if (!details) return null;

    const rows = [
        { label: 'Cédula:', value: details.cedula },
        { label: 'Nombres:', value: details.nombres },
        { label: 'Apellidos:', value: details.apellidos },
        { label: 'Institución:', value: details.institucion },
        { label: 'Cargo:', value: details.cargo },
        { label: 'Fecha de Emisión:', value: details.issued_at },
        { label: 'Fecha de Expiración:', value: details.expires_at },
        { label: 'Caducado:', value: details.expired, isStatus: true },
        { label: 'Revocado:', value: details.revoked, isStatus: true },
    ];

    return (
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            {/* Título superior centrado estilo FirmaEC */}
            <div className="bg-muted/60 border-b border-border px-4 py-3 text-center">
                <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-foreground">
                    Resultados de Verificación de Certificado Electrónico
                </h3>
            </div>

            <div className="p-4 sm:p-5">
                <div className="rounded-lg border border-border overflow-hidden">
                    {/* Sub-cabecera: Datos del Certificado */}
                    <div className="bg-background px-4 py-2 text-xs font-semibold text-foreground border-b border-border">
                        Datos del Certificado
                    </div>

                    {/* Banda Azul Corporativa: Certificado Emitido por */}
                    <div className="bg-primary px-4 py-2 text-xs sm:text-sm font-semibold text-primary-foreground">
                        Certificado Emitido por: {details.issued_by}
                    </div>

                    {/* Filas alternadas (Zebra Striping) */}
                    <div className="divide-y divide-border/60 text-xs sm:text-sm">
                        {rows.map((row) => (
                            <div
                                key={row.label}
                                className="flex items-center px-4 py-2 odd:bg-background even:bg-muted/40"
                            >
                                <span className="w-40 sm:w-48 shrink-0 font-medium text-foreground">
                                    {row.label}
                                </span>
                                <span
                                    className={`font-normal ${
                                        row.isStatus
                                            ? row.value === 'NO'
                                                ? 'font-semibold text-emerald-700'
                                                : 'font-semibold text-destructive'
                                            : 'text-foreground'
                                    }`}
                                >
                                    {row.value || ''}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function Index({
    activeTab = 'certificate',
    result = null,
    certificateResult = null,
    certError = null,
}) {
    const [tab, setTab] = useState(activeTab);
    const [localCertResult, setLocalCertResult] = useState(certificateResult);
    const [localCertError, setLocalCertError] = useState(certError);
    const [localDocResult, setLocalDocResult] = useState(result);

    const certInputRef = useRef(null);
    const docInputRef = useRef(null);

    useEffect(() => {
        setTab(activeTab);
    }, [activeTab]);

    useEffect(() => {
        setLocalCertResult(certificateResult);
    }, [certificateResult]);

    useEffect(() => {
        setLocalCertError(certError);
    }, [certError]);

    useEffect(() => {
        setLocalDocResult(result);
    }, [result]);

    // Formulario 1: Validar Certificado (.p12 / .pfx)
    const certForm = useForm({
        certificate: null,
        password: '',
    });

    const submitCertificate = (e) => {
        e.preventDefault();
        setLocalCertError(null);
        certForm.post(route('verification.certificate'), {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const resetCertificateForm = () => {
        certForm.reset();
        certForm.clearErrors();
        setLocalCertResult(null);
        setLocalCertError(null);
        if (certInputRef.current) {
            certInputRef.current.value = '';
        }
    };

    // Formulario 2: Verificar Documento PDF
    const docForm = useForm({
        document: null,
    });

    const submitDocument = (e) => {
        e.preventDefault();
        docForm.post(route('verification.verify'), {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const resetDocumentForm = () => {
        docForm.reset();
        docForm.clearErrors();
        setLocalDocResult(null);
        if (docInputRef.current) {
            docInputRef.current.value = '';
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Verificación y Validación" />

            <div className="py-8">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
                    {/* Encabezado Principal */}
                    <div className="bg-card border rounded-xl p-6 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-lg bg-primary/10 text-primary">
                                <ShieldCheck className="h-6 w-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                    Validación de Certificados y Documentos
                                </h1>
                                <p className="text-sm text-muted-foreground mt-0.5">
                                    Verifica la vigencia de archivos .p12 / .pfx o audita las firmas incrustadas en un PDF.
                                </p>
                            </div>
                        </div>

                        {/* Pestañas tipo FirmaEC */}
                        <div className="mt-6 flex border-b border-border gap-2">
                            <button
                                type="button"
                                onClick={() => setTab('certificate')}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                                    tab === 'certificate'
                                        ? 'border-primary text-primary bg-primary/5 rounded-t-lg'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <ShieldCheck className="h-4 w-4" />
                                Validar Certificado (.p12 / .pfx)
                            </button>

                            <button
                                type="button"
                                onClick={() => setTab('document')}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                                    tab === 'document'
                                        ? 'border-primary text-primary bg-primary/5 rounded-t-lg'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <FileCheck2 className="h-4 w-4" />
                                Verificar Documento PDF
                            </button>
                        </div>
                    </div>

                    {/* PESTAÑA 1: VALIDAR CERTIFICADO (Estilo FirmaEC) */}
                    {tab === 'certificate' && (
                        <div className="space-y-6">
                            <Card className="shadow-sm">
                                <CardHeader className="pb-4">
                                    <CardTitle className="text-base">Parámetros del Certificado</CardTitle>
                                    <CardDescription>
                                        Selecciona tu archivo PKCS#12 (.p12 o .pfx) e ingresa su clave de acceso.
                                    </CardDescription>
                                </CardHeader>

                                <CardContent>
                                    <form onSubmit={submitCertificate} className="space-y-4">
                                        {/* Fila Certificado */}
                                        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-4">
                                            <label className="sm:col-span-3 text-sm font-medium text-foreground flex items-center gap-1.5">
                                                <FolderOpen className="h-4 w-4 text-primary" />
                                                Certificado
                                            </label>
                                            <div className="sm:col-span-9">
                                                <input
                                                    ref={certInputRef}
                                                    type="file"
                                                    accept=".p12,.pfx"
                                                    onChange={(e) =>
                                                        certForm.setData('certificate', e.target.files[0] || null)
                                                    }
                                                    className="block w-full rounded-md border border-input bg-background text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:border-0 file:border-r file:border-input file:text-xs file:font-semibold file:bg-muted file:text-foreground hover:file:bg-muted/80 cursor-pointer"
                                                    required
                                                />
                                                {certForm.errors.certificate && (
                                                    <p className="mt-1 text-xs font-medium text-destructive">
                                                        {certForm.errors.certificate}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Fila Contraseña */}
                                        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-4">
                                            <label className="sm:col-span-3 text-sm font-medium text-foreground flex items-center gap-1.5">
                                                <Lock className="h-4 w-4 text-primary" />
                                                Contraseña
                                            </label>
                                            <div className="sm:col-span-9">
                                                <input
                                                    type="password"
                                                    placeholder="••••••••••••••••"
                                                    value={certForm.data.password}
                                                    onChange={(e) => certForm.setData('password', e.target.value)}
                                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                                    required
                                                />
                                                {certForm.errors.password && (
                                                    <p className="mt-1 text-xs font-medium text-destructive">
                                                        {certForm.errors.password}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Error de lectura PKCS#12 */}
                                        {localCertError && (
                                            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs sm:text-sm font-medium text-destructive">
                                                {localCertError}
                                            </div>
                                        )}

                                        {/* Botones Validar / Restablecer */}
                                        <div className="flex justify-end gap-3 pt-2 border-t border-border">
                                            <Button
                                                type="submit"
                                                disabled={certForm.processing}
                                                className="gap-2 min-w-[115px]"
                                            >
                                                {certForm.processing ? (
                                                    <>
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                        Validando...
                                                    </>
                                                ) : (
                                                    <>
                                                        <ShieldCheck className="h-4 w-4" />
                                                        Validar
                                                    </>
                                                )}
                                            </Button>

                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={resetCertificateForm}
                                                disabled={certForm.processing}
                                                className="gap-2 min-w-[115px]"
                                            >
                                                <RotateCcw className="h-4 w-4" />
                                                Restablecer
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>

                            {/* Tabla de Resultados estilo FirmaEC */}
                            {localCertResult?.details && (
                                <CertificateResultTable details={localCertResult.details} />
                            )}
                        </div>
                    )}

                    {/* PESTAÑA 2: VERIFICAR DOCUMENTO PDF */}
                    {tab === 'document' && (
                        <div className="space-y-6">
                            <Card className="shadow-sm">
                                <CardHeader className="pb-4">
                                    <CardTitle className="text-base">Auditar Documento PDF Firmado</CardTitle>
                                    <CardDescription>
                                        Comprueba que el documento no haya sido alterado y extrae los datos de sus firmantes.
                                    </CardDescription>
                                </CardHeader>

                                <CardContent>
                                    <form onSubmit={submitDocument} className="space-y-4">
                                        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-4">
                                            <label className="sm:col-span-3 text-sm font-medium text-foreground flex items-center gap-1.5">
                                                <FileText className="h-4 w-4 text-primary" />
                                                Documento PDF
                                            </label>
                                            <div className="sm:col-span-9">
                                                <input
                                                    ref={docInputRef}
                                                    type="file"
                                                    accept=".pdf"
                                                    onChange={(e) =>
                                                        docForm.setData('document', e.target.files[0] || null)
                                                    }
                                                    className="block w-full rounded-md border border-input bg-background text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:border-0 file:border-r file:border-input file:text-xs file:font-semibold file:bg-muted file:text-foreground hover:file:bg-muted/80 cursor-pointer"
                                                    required
                                                />
                                                {docForm.errors.document && (
                                                    <p className="mt-1 text-xs font-medium text-destructive">
                                                        {docForm.errors.document}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex justify-end gap-3 pt-2 border-t border-border">
                                            <Button
                                                type="submit"
                                                disabled={docForm.processing || !docForm.data.document}
                                                className="gap-2 min-w-[115px]"
                                            >
                                                {docForm.processing ? (
                                                    <>
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                        Verificando...
                                                    </>
                                                ) : (
                                                    <>
                                                        <FileSearch className="h-4 w-4" />
                                                        Verificar
                                                    </>
                                                )}
                                            </Button>

                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={resetDocumentForm}
                                                disabled={docForm.processing}
                                                className="gap-2 min-w-[115px]"
                                            >
                                                <RotateCcw className="h-4 w-4" />
                                                Restablecer
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>

                            {/* Resultados del PDF */}
                            {localDocResult && (
                                <div className="space-y-5">
                                    <Card
                                        className={`border-l-4 shadow-sm ${
                                            localDocResult.status === 'valid'
                                                ? 'border-l-primary'
                                                : localDocResult.status === 'unsigned'
                                                ? 'border-l-amber-500'
                                                : 'border-l-destructive'
                                        }`}
                                    >
                                        <CardContent className="p-5 space-y-3">
                                            <div className="flex items-start gap-3">
                                                {localDocResult.status === 'valid' && (
                                                    <ShieldCheck className="h-6 w-6 text-primary shrink-0 mt-0.5" />
                                                )}
                                                {localDocResult.status === 'unsigned' && (
                                                    <ShieldAlert className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
                                                )}
                                                {localDocResult.status === 'tampered' && (
                                                    <ShieldX className="h-6 w-6 text-destructive shrink-0 mt-0.5" />
                                                )}
                                                <div>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <h2 className="text-base font-bold text-foreground">
                                                            {localDocResult.status === 'valid' &&
                                                                'Firma Electrónica Válida'}
                                                            {localDocResult.status === 'unsigned' &&
                                                                'Documento Sin Firma Digital'}
                                                            {localDocResult.status === 'tampered' &&
                                                                'Firma Inválida o Documento Alterado'}
                                                        </h2>
                                                        <Badge variant="secondary">
                                                            {localDocResult.signatures.length}{' '}
                                                            {localDocResult.signatures.length === 1
                                                                ? 'firma'
                                                                : 'firmas'}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                                                        {localDocResult.message}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="rounded-lg bg-muted/40 p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                <span className="font-medium text-foreground">
                                                    {localDocResult.file.name} ({localDocResult.file.size})
                                                </span>
                                                <span className="font-mono text-muted-foreground flex items-center gap-1 break-all">
                                                    <Fingerprint className="h-3.5 w-3.5 shrink-0" />
                                                    SHA-256: {localDocResult.file.sha256}
                                                </span>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    {localDocResult.signatures.map((sig) => (
                                        <div key={sig.index} className="space-y-2">
                                            <div className="flex items-center justify-between px-1">
                                                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                                    Firmante #{sig.index}
                                                    {sig.signed_at ? ` · Estampado el ${sig.signed_at}` : ''}
                                                </span>
                                                {sig.integrity_valid ? (
                                                    <Badge variant="secondary" className="gap-1">
                                                        <CheckCircle2 className="h-3 w-3" />
                                                        Integridad Intacta
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="destructive" className="gap-1">
                                                        <XCircle className="h-3 w-3" />
                                                        Alterado
                                                    </Badge>
                                                )}
                                            </div>

                                            <CertificateResultTable details={sig.details} />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
