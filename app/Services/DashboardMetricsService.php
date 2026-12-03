<?php

namespace App\Services;

use App\Models\Certificate;
use App\Models\Document;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class DashboardMetricsService
{
    public function getMetricsForUser(int $userId, string $range = '30d'): array
    {
        $now = Carbon::now();
        $certificates = Certificate::where('user_id', $userId)->get();
        $health = $this->calculateCertificateHealth($certificates);

        return [
            'kpis' => [
                'totalDocuments' => Document::where('user_id', $userId)
                    ->where('status', 'signed')
                    ->count(),
                'documentsThisMonth' => Document::where('user_id', $userId)
                    ->where('status', 'signed')
                    ->whereNotNull('signed_at')
                    ->whereMonth('signed_at', $now->month)
                    ->whereYear('signed_at', $now->year)
                    ->count(),
                'totalCertificates' => $certificates->count(),
                'expiringSoon' => $health['expiringSoon'] + $health['expired'],
            ],
            'charts' => [
                'timeline' => $this->buildTimeline($userId, $range),
                'byCertificate' => $this->buildUsageByCertificate($userId),
                'certificateHealth' => $health,
            ],
        ];
    }

    private function buildTimeline(int $userId, string $range): array
    {
        if ($range === '12m') {
            $startDate = Carbon::now()->subMonths(11)->startOfMonth();

            $raw = Document::where('user_id', $userId)
                ->where('status', 'signed')
                ->whereNotNull('signed_at')
                ->where('signed_at', '>=', $startDate)
                ->select(
                    DB::raw("DATE_FORMAT(signed_at, '%Y-%m') as period"),
                    DB::raw('COUNT(*) as total')
                )
                ->groupBy('period')
                ->pluck('total', 'period');

            $labels = [];
            $values = [];

            for ($i = 0; $i < 12; $i++) {
                $date = $startDate->copy()->addMonths($i);
                $labels[] = ucfirst($date->translatedFormat('M Y'));
                $values[] = (int) ($raw[$date->format('Y-m')] ?? 0);
            }

            return ['labels' => $labels, 'values' => $values];
        }

        $days = $range === '7d' ? 7 : 30;
        $startDate = Carbon::now()->subDays($days - 1)->startOfDay();

        $raw = Document::where('user_id', $userId)
            ->where('status', 'signed')
            ->whereNotNull('signed_at')
            ->where('signed_at', '>=', $startDate)
            ->select(
                DB::raw('DATE(signed_at) as period'),
                DB::raw('COUNT(*) as total')
            )
            ->groupBy('period')
            ->pluck('total', 'period');

        $labels = [];
        $values = [];

        for ($i = 0; $i < $days; $i++) {
            $date = $startDate->copy()->addDays($i);
            $labels[] = $date->format('d/m');
            $values[] = (int) ($raw[$date->format('Y-m-d')] ?? 0);
        }

        return ['labels' => $labels, 'values' => $values];
    }

    private function buildUsageByCertificate(int $userId): array
    {
        $rows = Document::where('documents.user_id', $userId)
            ->where('documents.status', 'signed')
            ->leftJoin('certificates', 'documents.certificate_id', '=', 'certificates.id')
            ->select(
                DB::raw("COALESCE(certificates.name, 'Certificado eliminado') as cert_name"),
                DB::raw('COUNT(documents.id) as total')
            )
            ->groupBy('documents.certificate_id', 'certificates.name')
            ->orderByDesc('total')
            ->limit(6)
            ->get();

        return [
            'labels' => $rows->pluck('cert_name'),
            'values' => $rows->pluck('total'),
        ];
    }

    private function calculateCertificateHealth(Collection $certificates): array
    {
        $threshold = Carbon::now()->addDays(30);
        $valid = 0;
        $expiringSoon = 0;
        $expired = 0;

        foreach ($certificates as $cert) {
            if (! $cert->valid_to) {
                $valid++;
                continue;
            }

            $validTo = Carbon::parse($cert->valid_to);

            if ($validTo->isPast() || $cert->status !== 'active') {
                $expired++;
            } elseif ($validTo->lte($threshold)) {
                $expiringSoon++;
            } else {
                $valid++;
            }
        }

        return [
            'valid' => $valid,
            'expiringSoon' => $expiringSoon,
            'expired' => $expired,
        ];
    }
}
