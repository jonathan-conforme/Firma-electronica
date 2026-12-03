<?php

namespace Tests\Unit\Services\ElectronicSignature;

use App\Services\ElectronicSignature\CertificateService;
use App\Services\ElectronicSignature\SignatureService;
use Tests\TestCase;

class SignatureServiceTest extends TestCase
{
    private function certificatePath(): string
    {
        return storage_path(
            'app/private/certificates/firma-prueba.p12'
        );
    }

    private function certificateData(): array
    {
        $service = app(CertificateService::class);

        return $service->readPkcs12(
            $this->certificatePath(),
            '092195'
        );
    }

    public function test_it_can_sign_data(): void
    {
        $certificate = $this->certificateData();

        $service = app(SignatureService::class);

        $data = 'Documento de prueba';

        $signature = $service->signBase64(
            $data,
            $certificate['private_key']
        );

        $this->assertNotEmpty($signature);
        $this->assertIsString($signature);
    }

    public function test_a_valid_signature_is_verified(): void
    {
        $certificate = $this->certificateData();

        $service = app(SignatureService::class);

        $data = 'Documento de prueba';

        $signature = $service->signBase64(
            $data,
            $certificate['private_key']
        );

        $result = $service->verifyBase64(
            $data,
            $signature,
            $certificate['certificate']
        );

        $this->assertTrue($result);
    }

    public function test_modified_data_invalidates_the_signature(): void
    {
        $certificate = $this->certificateData();

        $service = app(SignatureService::class);

        $originalData = 'Documento de prueba';

        $signature = $service->signBase64(
            $originalData,
            $certificate['private_key']
        );

        $result = $service->verifyBase64(
            'Documento modificado',
            $signature,
            $certificate['certificate']
        );

        $this->assertFalse($result);
    }

    public function test_modified_signature_is_rejected(): void
    {
        $certificate = $this->certificateData();

        $service = app(SignatureService::class);

        $data = 'Documento de prueba';

        $signature = $service->signBase64(
            $data,
            $certificate['private_key']
        );

        $signatureBytes = base64_decode($signature, true);

        $signatureBytes[0] = chr(
            ord($signatureBytes[0]) ^ 1
        );

        $modifiedSignature = base64_encode(
            $signatureBytes
        );

        $result = $service->verifyBase64(
            $data,
            $modifiedSignature,
            $certificate['certificate']
        );

        $this->assertFalse($result);
    }
}
