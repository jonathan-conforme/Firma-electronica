<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user(),
            ],
            'notifications' => function () use ($request) {
                $user = $request->user();
                if (! $user) {
                    return [];
                }

                // 1. Alertas de certificados activos caducados o próximos a vencer (<= 30 días)
                $certAlerts = $user->certificates()
                    ->where('status', 'active')
                    ->whereNotNull('valid_to')
                    ->where('valid_to', '<=', now()->addDays(30))
                    ->orderBy('valid_to')
                    ->get()
                    ->map(function ($cert) {
                        $validTo = Carbon::parse($cert->valid_to);
                        $expired = $validTo->isPast();

                        return [
                            'id'      => 'cert-' . $cert->id,
                            'type'    => 'warning',
                            'title'   => $expired ? 'Certificado caducado' : 'Certificado próximo a vencer',
                            'message' => $expired
                                ? "El certificado \"{$cert->name}\" caducó {$validTo->diffForHumans()}."
                                : "El certificado \"{$cert->name}\" vence {$validTo->diffForHumans()}.",
                            'time'    => $validTo->format('d/m/Y'),
                            'read'    => false,
                            'href'    => route('certificates.index'),
                        ];
                    });

                // 2. Confirmaciones de documentos firmados en las últimas 24 horas
                $recentDocs = $user->documents()
                    ->where('status', 'signed')
                    ->where('signed_at', '>=', now()->subDay())
                    ->latest('signed_at')
                    ->take(5)
                    ->get()
                    ->map(function ($doc) {
                        $signedAt = Carbon::parse($doc->signed_at);

                        return [
                            'id'      => 'doc-' . $doc->id,
                            'type'    => 'success',
                            'title'   => 'Documento firmado correctamente',
                            'message' => "Se estampó la firma electrónica en \"{$doc->name}\".",
                            'time'    => $signedAt->diffForHumans(),
                            'read'    => false,
                            'href'    => route('documents.index'),
                        ];
                    });

                return $certAlerts
                    ->concat($recentDocs)
                    ->values()
                    ->all();
            },
        ];
    }
}
