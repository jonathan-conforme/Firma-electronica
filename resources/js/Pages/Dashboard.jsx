import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

// Componentes shadcn/ui
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';

// Iconos corporativos
import {
    FileCheck2,
    ShieldCheck,
    AlertTriangle,
    TrendingUp,
    FileSignature,
    Plus,
    BarChart3,
} from 'lucide-react';

// Registrar módulos de Chart.js
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

export default function Dashboard({ range = '30d', kpis, charts }) {
    const handleRangeChange = (newRange) => {
        router.get(
            route('dashboard'),
            { range: newRange },
            { preserveState: true, preserveScroll: true }
        );
    };

    // 1. Configuración Gráfico de Línea (Evolución)
    const timelineData = {
        labels: charts?.timeline?.labels || [],
        datasets: [
            {
                label: 'Documentos firmados',
                data: charts?.timeline?.values || [],
                borderColor: '#324F7B',
                backgroundColor: 'rgba(50, 79, 123, 0.14)',
                pointBackgroundColor: '#5067AA',
                pointBorderColor: '#FFFFFF',
                pointRadius: 4,
                pointHoverRadius: 6,
                borderWidth: 2.5,
                tension: 0.35,
                fill: true,
            },
        ],
    };

    const timelineOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: '#1e293b',
                padding: 10,
                cornerRadius: 8,
            },
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { color: '#64748b', font: { size: 11 } },
            },
            y: {
                beginAtZero: true,
                ticks: { stepSize: 1, color: '#64748b', font: { size: 11 } },
                grid: { color: 'rgba(134, 166, 222, 0.2)' },
            },
        },
    };

    // 2. Configuración Gráfico de Barras (Uso por Certificado)
    const certificateBarData = {
        labels: charts?.byCertificate?.labels || [],
        datasets: [
            {
                label: 'Firmas realizadas',
                data: charts?.byCertificate?.values || [],
                backgroundColor: ['#324F7B', '#5067AA', '#86A6DE', '#3b6998', '#6b8cce', '#9fb8e6'],
                borderRadius: 6,
                barThickness: 22,
            },
        ],
    };

    const certificateBarOptions = {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
        },
        scales: {
            x: {
                beginAtZero: true,
                ticks: { stepSize: 1, color: '#64748b', font: { size: 11 } },
                grid: { color: 'rgba(134, 166, 222, 0.2)' },
            },
            y: {
                grid: { display: false },
                ticks: { color: '#334155', font: { size: 12, weight: '500' } },
            },
        },
    };

    // 3. Configuración Gráfico de Dona (Salud de Certificados)
    const health = charts?.certificateHealth || { valid: 0, expiringSoon: 0, expired: 0 };
    const doughnutData = {
        labels: ['Vigentes', 'Por vencer (<30d)', 'Vencidos'],
        datasets: [
            {
                data: [health.valid, health.expiringSoon, health.expired],
                backgroundColor: ['#324F7B', '#86A6DE', '#ef4444'],
                borderColor: '#ffffff',
                borderWidth: 2,
                hoverOffset: 4,
            },
        ],
    };

    const doughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    usePointStyle: true,
                    padding: 16,
                    color: '#334155',
                    font: { size: 12 },
                },
            },
        },
    };

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard" />

            <div className="py-8">
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
                    {/* Cabecera Corporativa con Accesos Rápidos */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-card border rounded-xl p-6 shadow-sm">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                                    <BarChart3 className="h-6 w-6" />
                                </div>
                                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                    Panel de Control y Métricas
                                </h1>
                            </div>
                            <p className="text-sm text-muted-foreground pl-12">
                                Monitorea el volumen de documentos firmados y el estado de vigencia de tus certificados.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <Button variant="outline" asChild className="gap-2">
                                <Link href={route('certificates.index')}>
                                    <Plus className="h-4 w-4" />
                                    Certificados
                                </Link>
                            </Button>
                            <Button asChild className="gap-2 shadow-sm">
                                <Link href={route('documents.index')}>
                                    <FileSignature className="h-4 w-4" />
                                    Firmar Documento
                                </Link>
                            </Button>
                        </div>
                    </div>

                    {/* KPIs Principales */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Total Firmados
                                </CardTitle>
                                <FileCheck2 className="h-4 w-4 text-primary" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{kpis?.totalDocuments ?? 0}</div>
                                <p className="text-xs text-muted-foreground mt-1">Histórico acumulado</p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Firmados este Mes
                                </CardTitle>
                                <TrendingUp className="h-4 w-4 text-secondary" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{kpis?.documentsThisMonth ?? 0}</div>
                                <p className="text-xs text-muted-foreground mt-1">Actividad del mes en curso</p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Certificados Activos
                                </CardTitle>
                                <ShieldCheck className="h-4 w-4 text-primary" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{kpis?.totalCertificates ?? 0}</div>
                                <p className="text-xs text-muted-foreground mt-1">Registrados en bóveda</p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Alertas de Vigencia
                                </CardTitle>
                                <AlertTriangle
                                    className={`h-4 w-4 ${
                                        (kpis?.expiringSoon ?? 0) > 0 ? 'text-destructive' : 'text-muted-foreground'
                                    }`}
                                />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{kpis?.expiringSoon ?? 0}</div>
                                <p className="text-xs text-muted-foreground mt-1">Por vencer o caducados</p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Gráfico Principal Dinámico: Evolución de Firmas */}
                    <Card className="shadow-sm">
                        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                                <CardTitle className="text-lg">Actividad de Firma Electrónica</CardTitle>
                                <CardDescription>
                                    Cantidad de documentos PDF procesados en el período seleccionado.
                                </CardDescription>
                            </div>

                            {/* Selector Dinámico de Rango */}
                            <div className="inline-flex rounded-lg border bg-muted/40 p-1 self-start">
                                {[
                                    { id: '7d', label: '7 días' },
                                    { id: '30d', label: '30 días' },
                                    { id: '12m', label: '12 meses' },
                                ].map((item) => (
                                    <Button
                                        key={item.id}
                                        type="button"
                                        size="sm"
                                        variant={range === item.id ? 'default' : 'ghost'}
                                        onClick={() => handleRangeChange(item.id)}
                                        className="h-7 px-3 text-xs"
                                    >
                                        {item.label}
                                    </Button>
                                ))}
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="h-72 w-full">
                                <Line data={timelineData} options={timelineOptions} />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Fila Inferior: Dos Gráficos Complementarios */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Uso por Certificado (2 columnas) */}
                        <Card className="lg:col-span-2 shadow-sm">
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="text-lg">Documentos por Certificado</CardTitle>
                                        <CardDescription>
                                            Ranking de firmas digitales más utilizadas.
                                        </CardDescription>
                                    </div>
                                    <Badge variant="secondary">Top Certificados</Badge>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {charts?.byCertificate?.labels?.length > 0 ? (
                                    <div className="h-64 w-full">
                                        <Bar data={certificateBarData} options={certificateBarOptions} />
                                    </div>
                                ) : (
                                    <div className="h-64 flex items-center justify-center text-sm text-muted-foreground border border-dashed rounded-lg">
                                        Aún no hay suficientes datos para comparar certificados.
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Salud de Certificados (1 columna) */}
                        <Card className="shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-lg">Vigencia de Firmas</CardTitle>
                                <CardDescription>Estado actual de tus archivos .p12</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {(kpis?.totalCertificates ?? 0) > 0 ? (
                                    <div className="h-64 w-full flex items-center justify-center">
                                        <Doughnut data={doughnutData} options={doughnutOptions} />
                                    </div>
                                ) : (
                                    <div className="h-64 flex items-center justify-center text-sm text-muted-foreground border border-dashed rounded-lg">
                                        No hay certificados registrados.
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
