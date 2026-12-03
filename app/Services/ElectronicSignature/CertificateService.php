<?php

namespace App\Services\ElectronicSignature;

use App\Data\ElectronicSignature\CertificateData;
use RuntimeException;

class CertificateService
{
    /**
     * Lee un archivo PKCS#12 (.p12 / .pfx).
     *
     * @return array{certificate: string, private_key: string}
     */
    public function readPkcs12(
        string $path,
        string $password
    ): array {
        if (! is_file($path)) {
            throw new RuntimeException(
                "No se encontró el certificado PKCS#12: {$path}"
            );
        }

        $contents = file_get_contents($path);

        if ($contents === false) {
            throw new RuntimeException(
                'No se pudo leer el certificado PKCS#12.'
            );
        }

        $certificateData = [];

        if (! openssl_pkcs12_read(
            $contents,
            $certificateData,
            $password
        )) {
            throw new RuntimeException(
                'No se pudo abrir el certificado PKCS#12. '
                .'Verifica el archivo y la contraseña.'
            );
        }

        if (
            empty($certificateData['cert']) ||
            empty($certificateData['pkey'])
        ) {
            throw new RuntimeException(
                'El PKCS#12 no contiene certificado y clave privada válidos.'
            );
        }

        return [
            'certificate' => $certificateData['cert'],
            'private_key' => $certificateData['pkey'],
        ];
    }

    /**
     * Extrae información pública del certificado.
     *
     * Nunca devuelve la clave privada.
     */
    public function getCertificateInfo(
        string $certificate
    ): CertificateData {
        $info = openssl_x509_parse($certificate);

        if ($info === false) {
            throw new RuntimeException(
                'No se pudo analizar el certificado X.509.'
            );
        }

        return new CertificateData(
            subject: $info['subject'] ?? [],
            issuer: $info['issuer'] ?? [],
            serialNumber: $info['serialNumber'] ?? null,
            validFrom: isset($info['validFrom_time_t'])
                ? date('Y-m-d H:i:s', $info['validFrom_time_t'])
                : null,
            validTo: isset($info['validTo_time_t'])
                ? date('Y-m-d H:i:s', $info['validTo_time_t'])
                : null,
        );
    }

    /**
     * Genera un certificado PKCS#12 (.p12) para un titular, firmado por
     * la Autoridad de Certificación (CA) de tu empresa S.A.S.
     *
     * @return array{
     *     p12_content: string,
     *     common_name: string,
     *     issuer: array{CN: string, O: string},
     *     serial: string,
     *     valid_from: string,
     *     valid_to: string
     * }
     */
    public function generateClientPkcs12(
        string $givenName,
        string $surname,
        ?string $organization,
        ?string $title,
        string $email,
        string $password,
        string $identification,
        int $days = 365
    ): array {
        $openSslConfigPath = $this->getOpenSslConfigPath();

        $configArgs = [
            'private_key_bits' => 2048,
            'private_key_type' => OPENSSL_KEYTYPE_RSA,
            'digest_alg'       => 'sha256',
        ];

        if ($openSslConfigPath) {
            $configArgs['config'] = $openSslConfigPath;
        }

        // 1. Obtener o inicializar el certificado raíz de tu empresa S.A.S.
        $ca = $this->getOrCreatePlatformCa($configArgs);

        // 2. Generar la clave privada del titular
        $privateKey = openssl_pkey_new($configArgs);

        if ($privateKey === false) {
            $errorMsg = openssl_error_string() ?: 'Revisa que la ruta al openssl.cnf sea correcta.';
            throw new RuntimeException('No se pudo generar la clave privada: ' . $errorMsg);
        }

        // 3. Construir atributos X.509 estándar del titular
        $cleanGivenName = mb_strtoupper(trim($givenName), 'UTF-8');
        $cleanSurname = mb_strtoupper(trim($surname), 'UTF-8');
        $commonName = trim($cleanGivenName . ' ' . $cleanSurname);

        $dn = array_filter([
            'countryName'      => config('signature.ca_country', 'EC'),
            'organizationName' => $organization,
            'title'            => $title,
            'givenName'        => $cleanGivenName,
            'surname'          => $cleanSurname,
            'commonName'       => $commonName,
            'emailAddress'     => $email,
            'serialNumber'     => $identification,
        ], fn ($value) => $value !== null && trim((string) $value) !== '');

        // 4. Generar un número de serie entero positivo único
        $hexSerial = strtoupper(bin2hex(random_bytes(16)));
        $serialInt = abs((int) hexdec(substr($hexSerial, 0, 8)));

        // 5. Crear CSR y firmarlo con la CA de tu empresa S.A.S.
        $csr = openssl_csr_new($dn, $privateKey, $configArgs);

        if ($csr === false) {
            $errorMsg = openssl_error_string() ?: 'Error al construir la solicitud CSR.';
            throw new RuntimeException('No se pudo crear la solicitud CSR: ' . $errorMsg);
        }

        $x509 = openssl_csr_sign(
            $csr,
            $ca['cert'],
            $ca['key'],
            $days,
            $configArgs,
            $serialInt
        );

        if ($x509 === false) {
            throw new RuntimeException('No se pudo firmar el certificado con la CA de la empresa.');
        }

        // 6. Exportar a formato PKCS#12 (.p12) adjuntando el certificado de tu CA en la cadena
        $p12Content = '';
        if (! openssl_pkcs12_export(
            $x509,
            $p12Content,
            $privateKey,
            $password,
            ['extracerts' => $ca['cert']]
        )) {
            throw new RuntimeException('No se pudo exportar el archivo PKCS#12.');
        }

        $parsed = openssl_x509_parse($x509);

        return [
            'p12_content' => $p12Content,
            'common_name' => $commonName,
            'issuer'      => [
                'CN' => config('signature.ca_common_name', 'AUTORIDAD DE CERTIFICACION AQUARUTATECH S.A.S.'),
                'O'  => config('signature.ca_organization', 'AQUARUTATECH S.A.S.'),
            ],
            'serial'      => '0x' . $hexSerial,
            'valid_from'  => date('Y-m-d H:i:s', $parsed['validFrom_time_t']),
            'valid_to'    => date('Y-m-d H:i:s', $parsed['validTo_time_t']),
        ];
    }

    /**
     * Genera (si no existe) y retorna el certificado raíz y llave privada de tu empresa S.A.S.
     *
     * @return array{cert: string, key: string}
     */
    private function getOrCreatePlatformCa(array $configArgs): array
    {
        $caCommonName = config('signature.ca_common_name', 'AUTORIDAD DE CERTIFICACION AQUARUTATECH S.A.S.');
        $caOrganization = config('signature.ca_organization', 'AQUARUTATECH S.A.S.');
        $caCountry = config('signature.ca_country', 'EC');

        $caDir = storage_path('app/private/ca');
        $certPath = $caDir . '/platform_ca.crt';
        $keyPath = $caDir . '/platform_ca.key';

        if (is_file($certPath) && is_file($keyPath)) {
            $existingCert = file_get_contents($certPath);
            $parsed = @openssl_x509_parse($existingCert);

            if (($parsed['subject']['CN'] ?? '') === $caCommonName) {
                return [
                    'cert' => $existingCert,
                    'key'  => file_get_contents($keyPath),
                ];
            }
        }

        if (! is_dir($caDir)) {
            mkdir($caDir, 0755, true);
        }

        $caKey = openssl_pkey_new($configArgs);

        if ($caKey === false) {
            throw new RuntimeException('No se pudo generar la clave privada de la CA.');
        }

        $caDn = [
            'countryName'      => $caCountry,
            'organizationName' => $caOrganization,
            'commonName'       => $caCommonName,
        ];

        $caCsr = openssl_csr_new($caDn, $caKey, $configArgs);
        $caCert = openssl_csr_sign(
            $caCsr,
            null,
            $caKey,
            (int) config('signature.ca_validity_days', 3650),
            $configArgs,
            1
        );

        if ($caCert === false) {
            throw new RuntimeException('No se pudo firmar el certificado raíz de la CA.');
        }

        openssl_x509_export($caCert, $certOut);
        openssl_pkey_export($caKey, $keyOut, null, $configArgs);

        file_put_contents($certPath, $certOut);
        file_put_contents($keyPath, $keyOut);

        return [
            'cert' => $certOut,
            'key'  => $keyOut,
        ];
    }

   /**
     * Obtiene la ruta de configuración de OpenSSL:
     * 1. Si OPENSSL_CONF está definido en .env (a través de config/signature.php), lo respeta.
     * 2. Caso contrario, genera un openssl_ec.cnf limpio (válido para Windows y Linux)
     *    sin valores por defecto como "Internet Widgits Pty Ltd".
     */
    private function getOpenSslConfigPath(): string
    {
        $configuredPath = config('signature.openssl_conf');

        if (is_string($configuredPath) && $configuredPath !== '' && is_file($configuredPath)) {
            return $configuredPath;
        }

        $caDir = storage_path('app/private/ca');
        $customConfigPath = $caDir . '/openssl_ec.cnf';

        if (! is_file($customConfigPath)) {
            if (! is_dir($caDir)) {
                mkdir($caDir, 0755, true);
            }

            $cnfContent = <<<'CNF'
[ req ]
default_bits = 2048
distinguished_name = req_distinguished_name
string_mask = utf8only

[ req_distinguished_name ]
CNF;
            file_put_contents($customConfigPath, $cnfContent . PHP_EOL);
        }

        return $customConfigPath;
    }
}
