import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { toast, confirm } from '@/Utils/sweetAlert';

// Componentes shadcn/ui
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Separator } from '@/Components/ui/separator';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/Components/ui/dialog';

// Iconos corporativos (lucide-react)
import {
    ShieldCheck,
    KeyRound,
    UploadCloud,
    Download,
    Trash2,
    Calendar,
    Hash,
    UserCheck,
    Lock,
    FileBadge2,
    Loader2,
    Plus,
} from 'lucide-react';

export default function Index({ certificates = [] }) {
    const [openModal, setOpenModal] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        certificate: null,
        password: '',
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('certificates.store'), {
            forceFormData: true,
            onSuccess: () => {
                reset('name', 'certificate', 'password');
                setOpenModal(false);
                toast.success('Certificado subido correctamente.');
            },
            onError: () => {
                toast.error('Ocurrió un error al importar el certificado.');
            },
        });
    };

    // Manejador asíncrono para la eliminación
    const handleDelete = async (id) => {
        const result = await confirm({
            title: '¿Seguro que deseas eliminar este certificado?',
            text: 'Esta acción borrará el certificado de forma permanente.',
        });

        if (result.isConfirmed) {
            router.delete(route('certificates.destroy', id), {
                onSuccess: () => {
                    toast.success('Certificado eliminado.');
                },
                onError: () => {
                    toast.error('No se pudo eliminar el certificado.');
                },
            });
        }
    };

    const activeCount = certificates.filter(
        (c) => String(c.status).toLowerCase() === 'active' || String(c.status).toLowerCase() === 'activo'
    ).length;

    return (
        <AuthenticatedLayout>
            <Head title="Certificados" />

            <div className="py-8">
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
                    {/* Encabezado Corporativo + Botón Modal */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-card border rounded-xl p-6 shadow-sm">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                                    <ShieldCheck className="h-6 w-6" />
                                </div>
                                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                    Mis Certificados Electrónicos
                                </h1>
                            </div>
                            <p className="text-sm text-muted-foreground pl-12">
                                Administra tus archivos .p12 / .pfx, verifica su vigencia y descárgalos cuando los necesites.
                            </p>
                        </div>

                        {/* Modal con el Formulario de Importación */}
                        <Dialog open={openModal} onOpenChange={setOpenModal}>
                            <DialogTrigger asChild>
                                <Button size="lg" className="gap-2 shadow-sm shrink-0">
                                    <Plus className="h-4 w-4" />
                                    Importar Certificado
                                </Button>
                            </DialogTrigger>

                            <DialogContent className="max-w-lg">
                                <DialogHeader>
                                    <DialogTitle className="flex items-center gap-2 text-xl">
                                        <FileBadge2 className="h-5 w-5 text-primary" />
                                        Importar Certificado Digital
                                    </DialogTitle>
                                    <DialogDescription>
                                        Sube tu archivo de firma electrónica (.p12 o .pfx) junto con su clave de protección.
                                    </DialogDescription>
                                </DialogHeader>

                                <Separator />

                                <form onSubmit={submit} className="space-y-4 pt-1">
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium text-foreground">
                                            Nombre identificador
                                        </label>
                                        <input
                                            type="text"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                            placeholder="Ej. Firma Representante Legal"
                                        />
                                        {errors.name && (
                                            <p className="text-xs font-medium text-destructive">{errors.name}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                            <UploadCloud className="h-4 w-4 text-secondary" />
                                            Archivo de Certificado (.p12 / .pfx)
                                        </label>
                                        <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3.5 transition-colors hover:bg-muted/50">
                                            <input
                                                type="file"
                                                accept=".p12,.pfx"
                                                onChange={(e) => setData('certificate', e.target.files[0])}
                                                className="block w-full text-sm text-muted-foreground file:mr-4 file:py-1.5 file:px-3.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
                                            />
                                        </div>
                                        {errors.certificate && (
                                            <p className="text-xs font-medium text-destructive">{errors.certificate}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                            <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                                            Contraseña del certificado
                                        </label>
                                        <input
                                            type="password"
                                            placeholder="••••••••"
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                        />
                                        {errors.password && (
                                            <p className="text-xs font-medium text-destructive">{errors.password}</p>
                                        )}
                                    </div>

                                    <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setOpenModal(false)}
                                            disabled={processing}
                                        >
                                            Cancelar
                                        </Button>
                                        <Button type="submit" disabled={processing} className="gap-2">
                                            {processing ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                    Importando...
                                                </>
                                            ) : (
                                                <>
                                                    <UploadCloud className="h-4 w-4" />
                                                    Importar Certificado
                                                </>
                                            )}
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </DialogContent>
                        </Dialog>
                    </div>

                    {/* Paneles de Resumen (KPIs) */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Total Registrados
                                </CardTitle>
                                <KeyRound className="h-4 w-4 text-primary" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-foreground">{certificates.length}</div>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Certificados almacenados en bóveda
                                </p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Estado Operativo
                                </CardTitle>
                                <ShieldCheck className="h-4 w-4 text-secondary" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-foreground">
                                    {activeCount > 0 ? activeCount : certificates.length}
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Disponibles para firmar documentos
                                </p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Formato Soportado
                                </CardTitle>
                                <FileBadge2 className="h-4 w-4 text-primary" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-lg font-bold text-foreground">PKCS#12 (.p12 / .pfx)</div>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Estándar criptográfico X.509
                                </p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Listado de Certificados */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-foreground">
                                Certificados Registrados
                            </h2>
                            <span className="text-xs text-muted-foreground">
                                {certificates.length} {certificates.length === 1 ? 'registro' : 'registros'}
                            </span>
                        </div>

                        {certificates.length === 0 ? (
                            <Card className="border-dashed">
                                <CardContent className="flex flex-col items-center justify-center text-center py-12 px-4">
                                    <div className="p-3 rounded-full bg-primary/10 text-primary mb-3">
                                        <KeyRound className="h-8 w-8" />
                                    </div>
                                    <h3 className="text-base font-semibold text-foreground">
                                        Todavía no tienes certificados registrados
                                    </h3>
                                    <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-4">
                                        Importa tu archivo .p12 o .pfx para comenzar a firmar documentos electrónicamente.
                                    </p>
                                    <Button variant="outline" onClick={() => setOpenModal(true)} className="gap-2">
                                        <UploadCloud className="h-4 w-4" />
                                        Importar primer certificado
                                    </Button>
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                {certificates.map((certificate) => (
                                    <Card key={certificate.id} className="flex flex-col justify-between shadow-sm">
                                        <div>
                                            <CardHeader className="pb-3">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex items-start gap-3">
                                                        <div className="p-2 rounded-lg bg-primary/10 text-primary mt-0.5 shrink-0">
                                                            <FileBadge2 className="h-5 w-5" />
                                                        </div>
                                                        <div>
                                                            <CardTitle className="text-base leading-snug">
                                                                {certificate.name}
                                                            </CardTitle>
                                                            <CardDescription className="mt-1 flex items-center gap-1.5 text-xs">
                                                                <UserCheck className="h-3.5 w-3.5 text-secondary shrink-0" />
                                                                <span>
                                                                    {certificate.subject?.CN ?? 'Sin nombre'} ·{' '}
                                                                    <span className="font-mono">
                                                                        {certificate.subject?.serialNumber || 'N/A'}
                                                                    </span>
                                                                </span>
                                                            </CardDescription>
                                                        </div>
                                                    </div>

                                                    <Badge variant="secondary" className="shrink-0 capitalize">
                                                        {certificate.status}
                                                    </Badge>
                                                </div>
                                            </CardHeader>

                                            <CardContent className="space-y-3">
                                                <Separator />

                                                <div className="rounded-lg bg-muted/40 p-3 space-y-2.5 text-xs">
                                                    <div>
                                                        <span className="text-muted-foreground flex items-center gap-1 font-medium">
                                                            <Hash className="h-3 w-3" /> Número de Serie
                                                        </span>
                                                        <p className="font-mono text-foreground break-all mt-0.5">
                                                            {certificate.serial_number}
                                                        </p>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border/60">
                                                        <div>
                                                            <span className="text-muted-foreground flex items-center gap-1">
                                                                <Calendar className="h-3 w-3" /> Válido desde
                                                            </span>
                                                            <p className="font-medium text-foreground mt-0.5">
                                                                {certificate.valid_from}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <span className="text-muted-foreground flex items-center gap-1">
                                                                <Calendar className="h-3 w-3" /> Válido hasta
                                                            </span>
                                                            <p className="font-medium text-foreground mt-0.5">
                                                                {certificate.valid_to}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </div>

                                        <CardFooter className="bg-muted/20 border-t px-6 py-3 flex justify-end gap-2">
                                            <Button variant="outline" size="sm" asChild>
                                                <a
                                                    href={route('certificates.download', certificate.id)}
                                                    className="inline-flex items-center gap-1.5"
                                                >
                                                    <Download className="h-3.5 w-3.5" />
                                                    Descargar .p12
                                                </a>
                                            </Button>

                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleDelete(certificate.id)}
                                                className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive gap-1.5"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                Eliminar
                                            </Button>
                                        </CardFooter>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
