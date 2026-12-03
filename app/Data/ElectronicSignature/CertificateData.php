<?php

namespace App\Data\ElectronicSignature;


final readonly class CertificateData
{
    public function __construct(
        public array $subject,
        public array $issuer,
        public ?string $serialNumber,
        public ?string $validFrom,
        public ?string $validTo,
    ) {
    }

    public function isValid(): bool
    {
        if ($this->validFrom === null || $this->validTo === null) {
            return false;
        }

        $now = now();

        return $now->between(
            $this->validFrom,
            $this->validTo
        );
    }

    public function getCommonName(): ?string
    {
        return $this->subject['CN'] ?? null;
    }

    public function getOrganization(): ?string
    {
        return $this->subject['O'] ?? null;
    }

    public function getEmail(): ?string
    {
        return $this->subject['emailAddress'] ?? null;
    }
}
