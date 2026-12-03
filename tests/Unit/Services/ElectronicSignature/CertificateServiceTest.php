<?php

namespace Tests\Unit\Services\ElectronicSignature;

use App\Services\ElectronicSignature\CertificateService;
use Tests\TestCase;

class CertificateServiceTest extends TestCase
{
    private function certificatePath(): string
    {
        return storage_path(
            'app/private/certificates/firma-prueba.p12'
        );
    }

    public function test_it_can_read_a_valid_pkcs12_certificate(): void
    {
        $service = app(CertificateService::class);

        $result = $service->readPkcs12(
            $this->certificatePath(),
            '092195'
        );

        $this->assertArrayHasKey('certificate', $result);
        $this->assertArrayHasKey('private_key', $result);

        $this->assertNotEmpty($result['certificate']);
        $this->assertNotEmpty($result['private_key']);
    }

    public function test_it_rejects_an_invalid_password(): void
    {
        $service = app(CertificateService::class);

        $this->expectException(\RuntimeException::class);

        $service->readPkcs12(
            $this->certificatePath(),
            'password-incorrecta'
        );
    }

    public function test_it_rejects_a_missing_certificate(): void
    {
        $service = app(CertificateService::class);

        $this->expectException(\RuntimeException::class);

        $service->readPkcs12(
            storage_path(
                'app/private/certificates/no-existe.p12'
            ),
            '092195'
        );
    }

 public function test_it_can_extract_certificate_information(): void
{
    $service = app(CertificateService::class);

    $result = $service->readPkcs12(
        $this->certificatePath(),
        '092195'
    );

    $info = $service->getCertificateInfo(
        $result['certificate']
    );

    $this->assertInstanceOf(
        \App\Data\ElectronicSignature\CertificateData::class,
        $info
    );

    $this->assertIsArray($info->subject);
    $this->assertIsArray($info->issuer);

    $this->assertNotNull($info->serialNumber);
    $this->assertNotNull($info->validFrom);
    $this->assertNotNull($info->validTo);
}
}
