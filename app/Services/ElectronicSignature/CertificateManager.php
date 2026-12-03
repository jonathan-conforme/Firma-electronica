<?php

namespace App\Services\ElectronicSignature;

use App\Models\Certificate;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CertificateManager
{
    public function __construct(
        private readonly CertificateService $certificateService,
    ) {}

    public function import(
        User $user,
        UploadedFile $file,
        string $password,
        string $name
    ): Certificate {
        if (! in_array(
            strtolower($file->getClientOriginalExtension()),
            ['p12', 'pfx'],
            true
        )) {
            throw new RuntimeException(
                'El archivo debe ser .p12 o .pfx.'
            );
        }

        $temporaryPath = $file->getRealPath();

        if ($temporaryPath === false) {
            throw new RuntimeException(
                'No se pudo acceder al archivo.'
            );
        }

        $certificateData = $this->certificateService->readPkcs12(
            $temporaryPath,
            $password
        );

        $info = $this->certificateService->getCertificateInfo(
            $certificateData['certificate']
        );

        if (! $info->isValid()) {
            throw new RuntimeException(
                'El certificado no está vigente.'
            );
        }

        return DB::transaction(function () use (
            $user,
            $file,
            $name,
            $info
        ) {
            $path = $file->store(
                'certificates/'.$user->id,
                'local'
            );

            return Certificate::create([
                'user_id' => $user->id,
                'name' => $name,
                'serial_number' => $info->serialNumber,
                'subject' => $info->subject,
                'issuer' => $info->issuer,
                'valid_from' => $info->validFrom,
                'valid_to' => $info->validTo,
                'certificate_path' => $path,
                'status' => 'active',
            ]);
        });
    }

    public function createTestCertificate(
        User $user,
        string $name,
        string $givenName,
        string $surname,
        ?string $organization,
        ?string $title,
        string $email,
        string $password,
        string $identification
    ): Certificate {
        $generated = $this->certificateService->generateClientPkcs12(
            givenName: $givenName,
            surname: $surname,
            organization: $organization,
            title: $title,
            email: $email,
            password: $password,
            identification: $identification,
        );

        return DB::transaction(function () use (
            $user,
            $name,
            $givenName,
            $surname,
            $organization,
            $title,
            $email,
            $identification,
            $generated
        ) {
            $filename = 'certificates/'.$user->id.'/'.Str::uuid().'.p12';

            Storage::disk('local')->put($filename, $generated['p12_content']);

            return Certificate::create([
                'user_id' => $user->id,
                'name' => $name,
                'serial_number' => $generated['serial'],
                'subject' => array_filter([
                    'CN' => $generated['common_name'],
                    'GN' => mb_strtoupper(trim($givenName), 'UTF-8'),
                    'SN' => mb_strtoupper(trim($surname), 'UTF-8'),
                    'O' => $organization,
                    'title' => $title,
                    'emailAddress' => $email,
                    'serialNumber' => $identification,
                ], fn ($value) => $value !== null && trim((string) $value) !== ''),
                'issuer' => $generated['issuer'],
                'valid_from' => $generated['valid_from'],
                'valid_to' => $generated['valid_to'],
                'certificate_path' => $filename,
                'status' => 'active',
            ]);
        });
    }

    public function download(Certificate $certificate): StreamedResponse
    {
        if (! $certificate->certificate_path || ! Storage::disk('local')->exists($certificate->certificate_path)) {
            abort(404, 'El archivo del certificado no se encuentra disponible.');
        }

        $filename = $this->buildDownloadFilename($certificate);

        return Storage::disk('local')->download(
            $certificate->certificate_path,
            $filename,
            ['Content-Type' => 'application/x-pkcs12']
        );
    }

    private function buildDownloadFilename(Certificate $certificate): string
    {
        $subject = is_array($certificate->subject)
            ? $certificate->subject
            : (json_decode((string) $certificate->subject, true) ?? []);

        $issuer = is_array($certificate->issuer)
            ? $certificate->issuer
            : (json_decode((string) $certificate->issuer, true) ?? []);

        // 1. Empresa que registra / emite el certificado
        $companyRaw = $issuer['O']
            ?? $issuer['CN']
            ?? config('signature.ca_organization', 'AQUARUTATECH S.A.S.');
        $company = Str::upper(Str::slug($companyRaw));

        // 2. Número de RUC o Cédula del titular (incluye respaldo para OIDs de Ecuador)
        $rucRaw = $subject['serialNumber']
            ?? $subject['1.3.6.1.4.1.37947.3.11']
            ?? $subject['1.3.6.1.4.1.37442.3.11']
            ?? 'SIN-RUC';
        $ruc = preg_replace('/[^0-9A-Za-z]/', '', (string) $rucRaw) ?: 'SIN-RUC';

        // 3. Nombres y apellidos del usuario
        $holderRaw = $subject['CN']
            ?? trim(($subject['GN'] ?? '') . ' ' . ($subject['SN'] ?? ''))
            ?: $certificate->name;
        $holder = Str::upper(Str::slug($holderRaw));

        // 4. Fecha en que se generó
        $dateSource = $certificate->created_at ?? $certificate->valid_from ?? now();
        $date = Carbon::parse($dateSource)->format('Y-m-d');

        return "{$company}_{$ruc}_{$holder}_{$date}.p12";
    }
}
