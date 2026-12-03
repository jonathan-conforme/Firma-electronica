<?php

namespace App\Services\ElectronicSignature;

use Carbon\Carbon;
use Illuminate\Http\UploadedFile;

class PdfVerificationService
{
    /**
     * Valida un archivo PKCS#12 (.p12 / .pfx) con su contraseña
     * y devuelve los campos estructurados al estilo FirmaEC.
     */
    public function verifyCertificate(UploadedFile $file, string $password): array
    {
        $p12Content = file_get_contents($file->getRealPath());
        $certs = [];

        if (! @openssl_pkcs12_read($p12Content, $certs, $password)) {
            return [
                'success' => false,
                'message' => 'No se pudo abrir el certificado. Verifica que la contraseña sea correcta o que el archivo .p12/.pfx no esté dañado.',
            ];
        }

        $parsedCert = @openssl_x509_parse($certs['cert']);

        if (! $parsedCert) {
            return [
                'success' => false,
                'message' => 'El certificado no contiene una estructura X.509 válida.',
            ];
        }

        return [
            'success' => true,
            'file_name' => $file->getClientOriginalName(),
            'details' => $this->mapEcuadorCertificateFields($parsedCert),
        ];
    }

    /**
     * Audita las firmas electrónicas incrustadas dentro de un PDF.
     */
    public function verify(UploadedFile $file): array
    {
        $path = $file->getRealPath();
        $content = file_get_contents($path);
        $fileSize = strlen($content);
        $sha256 = hash_file('sha256', $path);

        preg_match_all(
            '/\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/',
            $content,
            $matches,
            PREG_SET_ORDER | PREG_OFFSET_CAPTURE
        );

        if (empty($matches)) {
            return [
                'has_signatures' => false,
                'is_valid' => false,
                'status' => 'unsigned',
                'message' => 'El documento PDF no contiene firmas electrónicas incrustadas.',
                'file' => [
                    'name' => $file->getClientOriginalName(),
                    'size' => $this->formatBytes($fileSize),
                    'sha256' => $sha256,
                ],
                'signatures' => [],
            ];
        }

        $signatures = [];
        $allValid = true;
        $totalSignatures = count($matches);

        foreach ($matches as $index => $match) {
            $offset1 = (int) $match[1][0];
            $len1 = (int) $match[2][0];
            $offset2 = (int) $match[3][0];
            $len2 = (int) $match[4][0];
            $byteRangePos = $match[0][1];

            $gapLength = $offset2 - ($offset1 + $len1);
            $gap = $gapLength > 0 ? substr($content, $offset1 + $len1, $gapLength) : '';

            preg_match('/<([0-9A-Fa-f\s]+)>/', $gap, $hexMatch);
            $rawHex = isset($hexMatch[1]) ? preg_replace('/\s+/', '', $hexMatch[1]) : '';

            $trimmedHex = rtrim($rawHex, '0');
            if (strlen($trimmedHex) % 2 !== 0) {
                $trimmedHex .= '0';
            }

            $derBinary = $trimmedHex !== '' ? @hex2bin($trimmedHex) : false;
            $isLastSignature = ($index === $totalSignatures - 1);
            $coversFullFile = ! $isLastSignature || (($offset2 + $len2) === $fileSize);
            $signedBytes = substr($content, $offset1, $len1) . substr($content, $offset2, $len2);

            $dictWindow = substr($content, max(0, $byteRangePos - 600), 1200);
            $meta = $this->extractSignatureDictionaryMeta($dictWindow);
            $parsed = $this->inspectPkcs7($derBinary, $signedBytes, $coversFullFile);

            if (! $parsed['integrity_valid']) {
                $allValid = false;
            }

            $signatures[] = array_merge($parsed, [
                'index' => $index + 1,
                'signed_at' => $meta['signed_at'],
                'reason' => $meta['reason'],
                'location' => $meta['location'],
                'covers_full_file' => $coversFullFile,
            ]);
        }

        return [
            'has_signatures' => true,
            'is_valid' => $allValid,
            'status' => $allValid ? 'valid' : 'tampered',
            'message' => $allValid
                ? 'Documento íntegro: todas las firmas digitales coinciden con el contenido original.'
                : 'Alerta de integridad: el documento fue modificado después de firmarse o la firma está corrupta.',
            'file' => [
                'name' => $file->getClientOriginalName(),
                'size' => $this->formatBytes($fileSize),
                'sha256' => $sha256,
            ],
            'signatures' => $signatures,
        ];
    }

    /**
     * Normaliza los campos X.509 y extensiones privadas OID de Ecuador al formato FirmaEC.
     */
    private function mapEcuadorCertificateFields(array $parsedCert): array
    {
        $subject = $parsedCert['subject'] ?? [];
        $issuer = $parsedCert['issuer'] ?? [];
        $extensions = $parsedCert['extensions'] ?? [];

        $oidData = $this->extractEcuadorExtensions($extensions, $subject);

        // Nombres y Apellidos
        $cn = $this->normalizeField($subject['CN'] ?? '') ?? '';
        $givenName = $oidData['nombres']
            ?? $this->normalizeField($subject['GN'] ?? $subject['givenName'] ?? $subject['2.5.4.42'] ?? null);
        $surname = $oidData['apellidos']
            ?? $this->normalizeField($subject['SN'] ?? $subject['surname'] ?? $subject['2.5.4.4'] ?? null);

        if (! $givenName && ! $surname && $cn !== '') {
            $parts = preg_split('/\s+/', trim($cn));
            if (count($parts) >= 4) {
                $givenName = implode(' ', array_slice($parts, 0, 2));
                $surname = implode(' ', array_slice($parts, 2));
            } elseif (count($parts) >= 2) {
                $givenName = $parts[0];
                $surname = implode(' ', array_slice($parts, 1));
            } else {
                $givenName = $cn;
                $surname = '';
            }
        }

        // Cédula / Pasaporte / RUC (ignorando UUIDs internos de serialNumber)
        $cedula = $oidData['cedula'];
        if (! $cedula) {
            $subjectSerial = $this->normalizeField(
                $subject['serialNumber'] ?? $subject['2.5.4.5'] ?? null
            ) ?? '';

            if ($subjectSerial !== '' && ! $this->isUuid($subjectSerial)) {
                $cedula = preg_replace('/^(CI|ID|PAS|RUC)[-\s:]*/i', '', $subjectSerial);
            }
        }

        // Institución y Cargo (limpiando textos propios de la CA en Personas Naturales)
        $issuerOrg = mb_strtoupper(trim($this->normalizeField($issuer['O'] ?? '') ?? ''));
        $rawOrg = trim($oidData['institucion'] ?? $this->normalizeField($subject['O'] ?? '') ?? '');
        $rawCargo = trim(
            $oidData['cargo']
            ?? $this->normalizeField($subject['title'] ?? $subject['2.5.4.12'] ?? $subject['OU'] ?? '')
            ?? ''
        );

        $caBoilerplate = [
            'ENTIDAD DE CERTIFICACION DE INFORMACION',
            'AUTORIDAD DE CERTIFICACION',
            'CERTIFICADO DE FIRMA ELECTRONICA',
            'PERSONA NATURAL',
        ];

        $institucion = ($rawOrg !== '' && mb_strtoupper($rawOrg) !== $issuerOrg) ? $rawOrg : '';
        $cargo = ($rawCargo !== '' && ! in_array(mb_strtoupper($rawCargo), $caBoilerplate, true)) ? $rawCargo : '';

        // Fechas y vigencia
        $validFrom = isset($parsedCert['validFrom_time_t'])
            ? Carbon::createFromTimestamp($parsedCert['validFrom_time_t'])
            : null;
        $validTo = isset($parsedCert['validTo_time_t'])
            ? Carbon::createFromTimestamp($parsedCert['validTo_time_t'])
            : null;

        $isExpired = $validTo ? $validTo->isPast() : false;
        $issuerName = $this->normalizeField($issuer['CN'] ?? $issuer['O'] ?? 'Emisor desconocido');

        return [
            'issued_by' => $issuerName,
            'cedula' => $cedula ?? '',
            'nombres' => mb_strtoupper($givenName ?? ''),
            'apellidos' => mb_strtoupper($surname ?? ''),
            'institucion' => $institucion,
            'cargo' => $cargo,
            'issued_at' => $validFrom?->format('Y-m-d H:i:s') ?? 'N/A',
            'expires_at' => $validTo?->format('Y-m-d H:i:s') ?? 'N/A',
            'expired' => $isExpired ? 'SI' : 'NO',
            'revoked' => 'NO',
            'is_self_signed' => ($subject['CN'] ?? '') === ($issuer['CN'] ?? ''),
            'serial_number' => $parsedCert['serialNumberHex'] ?? ($parsedCert['serialNumber'] ?? 'N/A'),
        ];
    }

    /**
     * Extrae los OIDs privados de las CAs acreditadas en Ecuador (ARCOTEL):
     * Firmasegura (61305), Security Data (37746), BCE (37947), ANF AC (37442/18332), Judicatura (43745), Uanataca (57891).
     */
    private function extractEcuadorExtensions(array $extensions, array $subject = []): array
    {
        $cedulaOids = [
            '1.3.6.1.4.1.61305.3.1',   // Nombre de la empresa S.A.S.
            '1.3.6.1.4.1.37746.3.1',   // Security Data
            '1.3.6.1.4.1.37947.3.1',   // Banco Central del Ecuador
            '1.3.6.1.4.1.37442.10.4',  // ANF AC Ecuador
            '1.3.6.1.4.1.18332.10.4',  // ANF AC
            '1.3.6.1.4.1.43745.3.1',   // Consejo de la Judicatura
            '1.3.6.1.4.1.57891.3.1',   // Uanataca Ecuador
        ];

        $nombresOids = [
            '1.3.6.1.4.1.61305.3.2',
            '1.3.6.1.4.1.37746.3.2',
            '1.3.6.1.4.1.37947.3.2',
            '1.3.6.1.4.1.57891.3.2',
        ];

        $primerApellidoOids = [
            '1.3.6.1.4.1.61305.3.3',
            '1.3.6.1.4.1.37746.3.3',
            '1.3.6.1.4.1.37947.3.3',
            '1.3.6.1.4.1.57891.3.3',
        ];

        $segundoApellidoOids = [
            '1.3.6.1.4.1.61305.3.4',
            '1.3.6.1.4.1.37746.3.4',
            '1.3.6.1.4.1.37947.3.4',
            '1.3.6.1.4.1.57891.3.4',
        ];

        $cargoOids = [
            '1.3.6.1.4.1.61305.3.5',
            '1.3.6.1.4.1.37746.3.5',
            '1.3.6.1.4.1.37947.3.5',
            '1.3.6.1.4.1.57891.3.5',
        ];

        $institucionOids = [
            '1.3.6.1.4.1.61305.3.6',
            '1.3.6.1.4.1.61305.3.10',
            '1.3.6.1.4.1.37746.3.6',
            '1.3.6.1.4.1.37947.3.6',
            '1.3.6.1.4.1.57891.3.6',
        ];

        $findFirst = function (array $oidList) use ($extensions, $subject): ?string {
            foreach ($oidList as $oid) {
                $raw = $extensions[$oid] ?? $subject[$oid] ?? null;
                if ($raw !== null) {
                    $decoded = $this->decodeAsn1String($raw);
                    if ($decoded !== null && $decoded !== '') {
                        return $decoded;
                    }
                }
            }
            return null;
        };

        $cedula = $findFirst($cedulaOids);

        // Respaldo: buscar número de identificación (10 o 13 dígitos) en extensiones empresariales ecuatorianas
        if (! $cedula) {
            foreach ($extensions as $oid => $raw) {
                if (preg_match('/^1\.3\.6\.1\.4\.1\.(61305|37746|37947|37442|18332|43745|57891)\./', (string) $oid)) {
                    $decoded = $this->decodeAsn1String($raw);
                    if ($decoded && preg_match('/^(?:CI-|ID-|RUC-)?(\d{10}|\d{13})$/i', $decoded, $m)) {
                        $cedula = $m[1];
                        break;
                    }
                }
            }
        }

        $apellido1 = $findFirst($primerApellidoOids);
        $apellido2 = $findFirst($segundoApellidoOids);
        $apellidos = trim(implode(' ', array_filter([$apellido1, $apellido2])));

        return [
            'cedula' => $cedula,
            'nombres' => $findFirst($nombresOids),
            'apellidos' => $apellidos !== '' ? $apellidos : null,
            'cargo' => $findFirst($cargoOids),
            'institucion' => $findFirst($institucionOids),
        ];
    }

    /**
     * Decodifica extensiones ASN.1 tanto en formato binario DER como en la salida
     * textual de OpenSSL 3.0+ (ej. "..0912345678").
     */
    private function decodeAsn1String(mixed $raw): ?string
    {
        if (! is_string($raw) || $raw === '') {
            return null;
        }

        $tag = ord($raw[0]);
        $stringTags = [0x0C, 0x13, 0x16, 0x14, 0x1E, 0x04];

        // 1. Formato binario DER puro (el byte de etiqueta es < 0x20)
        if (in_array($tag, $stringTags, true) && strlen($raw) >= 2) {
            $lenByte = ord($raw[1]);
            $offset = 2;
            $length = $lenByte;

            if ($lenByte === 0x81 && strlen($raw) >= 3) {
                $length = ord($raw[2]);
                $offset = 3;
            } elseif ($lenByte === 0x82 && strlen($raw) >= 4) {
                $length = (ord($raw[2]) << 8) | ord($raw[3]);
                $offset = 4;
            }

            $extracted = substr($raw, $offset, $length);
            if ($tag === 0x1E && function_exists('mb_convert_encoding')) {
                $extracted = mb_convert_encoding($extracted, 'UTF-8', 'UTF-16BE');
            }

            return trim(preg_replace('/[\x00-\x1F\x7F]/u', '', $extracted));
        }

        // 2. Formato OpenSSL 3.0 X509V3_EXT_dump_unknown (reemplaza etiqueta+longitud por "..")
        $cleaned = preg_replace('/[\x00-\x1F\x7F]/u', '', $raw);
        $cleaned = ltrim($cleaned, ". \t\n\r\0\x0B");

        return trim($cleaned);
    }

    private function isUuid(string $value): bool
    {
        return (bool) preg_match(
            '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i',
            trim($value)
        );
    }

    private function inspectPkcs7(string|false $derBinary, string $signedBytes, bool $coversFullFile): array
    {
        if ($derBinary === false || strlen($derBinary) < 32) {
            return [
                'integrity_valid' => false,
                'details' => [],
            ];
        }

        $pemPkcs7 = "-----BEGIN PKCS7-----\n"
            . chunk_split(base64_encode($derBinary), 64, "\n")
            . "-----END PKCS7-----\n";

        $certs = [];
        $readSuccess = @openssl_pkcs7_read($pemPkcs7, $certs);
        $details = [];

        if ($readSuccess && ! empty($certs)) {
            $leafCert = $this->selectLeafCertificate($certs);
            $parsedCert = @openssl_x509_parse($leafCert);
            if ($parsedCert) {
                $details = $this->mapEcuadorCertificateFields($parsedCert);
            }
        }

        $cryptoValid = $this->verifyDetachedCms($pemPkcs7, $signedBytes);

        return [
            'integrity_valid' => $cryptoValid && $coversFullFile,
            'details' => $details,
        ];
    }

    private function verifyDetachedCms(string $pemPkcs7, string $signedBytes): bool
    {
        if (! function_exists('openssl_cms_verify')) {
            return false;
        }

        $sigFile = tempnam(sys_get_temp_dir(), 'sig_');
        $dataFile = tempnam(sys_get_temp_dir(), 'dat_');

        try {
            file_put_contents($sigFile, $pemPkcs7);
            file_put_contents($dataFile, $signedBytes);

            $result = @openssl_cms_verify(
                $sigFile,
                OPENSSL_CMS_DETACHED | OPENSSL_CMS_BINARY | OPENSSL_CMS_NOVERIFY,
                null,
                [],
                null,
                $dataFile,
                null,
                null,
                OPENSSL_ENCODING_PEM
            );

            return $result === true;
        } finally {
            @unlink($sigFile);
            @unlink($dataFile);
        }
    }

    private function selectLeafCertificate(array $certs): string
    {
        foreach ($certs as $cert) {
            $parsed = @openssl_x509_parse($cert);
            $basicConstraints = $parsed['extensions']['basicConstraints'] ?? '';
            if (stripos($basicConstraints, 'CA:TRUE') === false) {
                return $cert;
            }
        }

        return $certs[0];
    }

    private function extractSignatureDictionaryMeta(string $window): array
    {
        $reason = null;
        $location = null;
        $signedAt = null;

        if (preg_match('/\/Reason\s*\(([^)]*)\)/', $window, $m)) {
            $reason = trim($m[1]) ?: null;
        }
        if (preg_match('/\/Location\s*\(([^)]*)\)/', $window, $m)) {
            $location = trim($m[1]) ?: null;
        }
        if (preg_match('/\/M\s*\(D:(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/', $window, $m)) {
            $signedAt = "{$m[1]}-{$m[2]}-{$m[3]} {$m[4]}:{$m[5]}:{$m[6]}";
        }

        return [
            'reason' => $reason,
            'location' => $location,
            'signed_at' => $signedAt,
        ];
    }

    private function normalizeField(mixed $value): ?string
    {
        if (is_array($value)) {
            return implode(', ', $value);
        }

        return $value !== null ? (string) $value : null;
    }

    private function formatBytes(int $bytes): string
    {
        if ($bytes >= 1048576) {
            return number_format($bytes / 1048576, 2) . ' MB';
        }

        return number_format(max(1, $bytes / 1024), 1) . ' KB';
    }
}
