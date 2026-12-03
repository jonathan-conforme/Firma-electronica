import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, Link } from '@inertiajs/react';
import { toast } from '@/Utils/sweetAlert';

// Componentes shadcn/ui
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Separator } from '@/Components/ui/separator';

// Iconos corporativos (lucide-react)
import {
    ShieldPlus,
    ShieldCheck,
    ArrowLeft,
    User,
    Building2,
    Briefcase,
    Mail,
    Lock,
    Eye,
    EyeOff,
    CreditCard,
    Tag,
    Loader2,
    KeyRound,
} from 'lucide-react';

export default function Create({ issuerName }) {
    const [holderType, setHolderType] = useState('natural'); // 'natural' | 'business'
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        name: '',
        identification: '',
        given_name: '',
        surname: '',
        organization: '',
        title: '',
        email: '',
        password: '',
    });

    const handleHolderTypeChange = (type) => {
        setHolderType(type);
        if (type === 'natural') {
            setData((prev) => ({
                ...prev,
                organization: '',
                title: '',
            }));
        }
    };

    const previewCommonName = [data.given_name, data.surname]
        .map((v) => v.trim())
        .filter(Boolean)
        .join(' ')
        .toUpperCase();

    const submit = (e) => {
        e.preventDefault();

        post(route('certificates.generate'), {
            onSuccess: () => {
                toast.success('Certificado generado correctamente.');
            },
            onError: () => {
                toast.error('Revisa los datos del formulario.');
            },
        });
    };

    const inputClass =
        'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2';

    return (
        <AuthenticatedLayout>
            <Head title="Emitir Certificado Electrónico" />

            <div className="py-8">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
                    {/* Encabezado Corporativo */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-card border rounded-xl p-6 shadow-sm">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                                    <ShieldPlus className="h-6 w-6" />
                                </div>
                                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                    Emitir Certificado Electrónico
                                </h1>
                            </div>
                            <p className="text-sm text-muted-foreground pl-12">
                                Genera un contenedor PKCS#12 (.p12) firmado por tu entidad certificadora.
                            </p>
                        </div>

                        <Button variant="outline" asChild className="shrink-0 gap-2">
                            <Link href={route('certificates.index')}>
                                <ArrowLeft className="h-4 w-4" />
                                Volver
                            </Link>
                        </Button>
                    </div>

                    {/* Formulario en Tarjeta Estructurada */}
                    <Card className="shadow-sm">
                        <form onSubmit={submit} autoComplete="off">
                            <CardHeader className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <CardTitle className="text-lg">Datos del Titular del Certificado</CardTitle>
                                        <CardDescription className="mt-1">
                                            Completa los atributos X.509 que quedarán incrustados dentro de la firma digital.
                                        </CardDescription>
                                    </div>
                                    <Badge variant="secondary">PKCS#12 · X.509</Badge>
                                </div>

                                {/* Emisor S.A.S. fijo */}
                                <div className="flex items-center gap-2.5 rounded-lg border border-primary/20 bg-primary/5 px-3.5 py-2.5 text-xs sm:text-sm">
                                    <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                                    <span className="text-muted-foreground">Entidad Emisora:</span>
                                    <strong className="font-semibold text-foreground">
                                        {issuerName || 'AUTORIDAD DE CERTIFICACION AQUARUTATECH S.A.S.'}
                                    </strong>
                                </div>
                            </CardHeader>

                            <CardContent className="space-y-6">
                                <Separator />

                                {/* Selector de Tipo de Titular */}
                                <div className="space-y-2.5">
                                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Tipo de Firma a Emitir
                                    </span>
                                    <div className="grid gap-3 md:grid-cols-2">
                                        <button
                                            type="button"
                                            onClick={() => handleHolderTypeChange('natural')}
                                            className={`flex items-center gap-3 rounded-lg border p-3.5 text-left transition-colors ${
                                                holderType === 'natural'
                                                    ? 'border-primary bg-primary/5 text-primary'
                                                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            <User className="h-4 w-4 shrink-0" />
                                            <div>
                                                <div className="text-sm font-semibold">Persona Natural</div>
                                                <div className="text-xs opacity-80">
                                                    Solo nombres, apellidos, cédula y correo
                                                </div>
                                            </div>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleHolderTypeChange('business')}
                                            className={`flex items-center gap-3 rounded-lg border p-3.5 text-left transition-colors ${
                                                holderType === 'business'
                                                    ? 'border-primary bg-primary/5 text-primary'
                                                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            <Building2 className="h-4 w-4 shrink-0" />
                                            <div>
                                                <div className="text-sm font-semibold">Representante / Empresa</div>
                                                <div className="text-xs opacity-80">
                                                    Incluye institución y cargo del firmante
                                                </div>
                                            </div>
                                        </button>
                                    </div>
                                </div>

                                <Separator />

                                {/* Sección 1: Identidad del Firmante */}
                                <div className="space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                            <User className="h-4 w-4 text-secondary" />
                                            1. Identidad del Firmante (Atributos X.509)
                                        </h3>

                                        {previewCommonName && (
                                            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2.5 py-0.5 text-xs font-mono text-muted-foreground">
                                                CN: {previewCommonName}
                                            </span>
                                        )}
                                    </div>

                                    <div className="grid gap-5 md:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                                <User className="h-3.5 w-3.5 text-muted-foreground" />
                                                Nombres (GN)
                                            </label>
                                            <input
                                                type="text"
                                                value={data.given_name}
                                                onChange={(e) => setData('given_name', e.target.value)}
                                                className={inputClass}
                                                placeholder="Ej. Jonathan Marcelo"
                                            />
                                            {errors.given_name && (
                                                <p className="text-xs font-medium text-destructive">{errors.given_name}</p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                                <User className="h-3.5 w-3.5 text-muted-foreground" />
                                                Apellidos (SN)
                                            </label>
                                            <input
                                                type="text"
                                                value={data.surname}
                                                onChange={(e) => setData('surname', e.target.value)}
                                                className={inputClass}
                                                placeholder="Ej. Conforme Tomala"
                                            />
                                            {errors.surname && (
                                                <p className="text-xs font-medium text-destructive">{errors.surname}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid gap-5 md:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                                <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                                                Cédula o RUC
                                            </label>
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={13}
                                                value={data.identification}
                                                onChange={(e) =>
                                                    setData('identification', e.target.value.replace(/\D/g, ''))
                                                }
                                                className={inputClass}
                                                placeholder="Ej. 0999999999"
                                            />
                                            {errors.identification && (
                                                <p className="text-xs font-medium text-destructive">
                                                    {errors.identification}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                                                Correo Electrónico del Titular
                                            </label>
                                            <input
                                                type="email"
                                                autoComplete="off"
                                                value={data.email}
                                                onChange={(e) => setData('email', e.target.value)}
                                                className={inputClass}
                                                placeholder="titular@ejemplo.com"
                                            />
                                            {errors.email && (
                                                <p className="text-xs font-medium text-destructive">{errors.email}</p>
                                            )}
                                        </div>
                                    </div>

                                    {holderType === 'business' && (
                                        <div className="grid gap-5 md:grid-cols-2 pt-1">
                                            <div className="space-y-1.5">
                                                <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                                    <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                                                    Institución / Empresa del Titular (O)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={data.organization}
                                                    onChange={(e) => setData('organization', e.target.value)}
                                                    className={inputClass}
                                                    placeholder="Ej. Empresa Cliente Cía. Ltda."
                                                />
                                                {errors.organization && (
                                                    <p className="text-xs font-medium text-destructive">
                                                        {errors.organization}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="space-y-1.5">
                                                <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                                    <Briefcase className="h-3.5 w-3.5 text-muted-foreground" />
                                                    Cargo / Título (Opcional)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={data.title}
                                                    onChange={(e) => setData('title', e.target.value)}
                                                    className={inputClass}
                                                    placeholder="Ej. Gerente General"
                                                />
                                                {errors.title && (
                                                    <p className="text-xs font-medium text-destructive">{errors.title}</p>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <Separator />

                                {/* Sección 2: Registro y Contraseña */}
                                <div className="space-y-4">
                                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                        <Tag className="h-4 w-4 text-secondary" />
                                        2. Identificación en Bóveda y Clave PKCS#12
                                    </h3>

                                    <div className="grid gap-5 md:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                                <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                                                Nombre de referencia
                                            </label>
                                            <input
                                                type="text"
                                                value={data.name}
                                                onChange={(e) => setData('name', e.target.value)}
                                                className={inputClass}
                                                placeholder="Ej. Firma Juan Pérez 2026"
                                            />
                                            {errors.name && (
                                                <p className="text-xs font-medium text-destructive">{errors.name}</p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                                <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                                                Contraseña para el archivo .p12
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type={showPassword ? 'text' : 'password'}
                                                    autoComplete="new-password"
                                                    value={data.password}
                                                    onChange={(e) => setData('password', e.target.value)}
                                                    className={`${inputClass} pr-10`}
                                                    placeholder="Mínimo 4 caracteres"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword((prev) => !prev)}
                                                    className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                                                    tabIndex={-1}
                                                >
                                                    {showPassword ? (
                                                        <EyeOff className="h-4 w-4" />
                                                    ) : (
                                                        <Eye className="h-4 w-4" />
                                                    )}
                                                </button>
                                            </div>
                                            {errors.password && (
                                                <p className="text-xs font-medium text-destructive">{errors.password}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {errors.generate && (
                                    <div className="rounded-md bg-destructive/10 border border-destructive/30 p-3 text-sm text-destructive font-medium">
                                        {errors.generate}
                                    </div>
                                )}
                            </CardContent>

                            <CardFooter className="bg-muted/30 border-t px-6 py-4 flex justify-end gap-3">
                                <Button variant="outline" asChild disabled={processing}>
                                    <Link href={route('certificates.index')}>Cancelar</Link>
                                </Button>

                                <Button type="submit" disabled={processing} className="gap-2">
                                    {processing ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Generando PKCS#12...
                                        </>
                                    ) : (
                                        <>
                                            <KeyRound className="h-4 w-4" />
                                            Generar .p12
                                        </>
                                    )}
                                </Button>
                            </CardFooter>
                        </form>
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
