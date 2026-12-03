<?php

namespace App\Services\ElectronicSignature;

use App\Models\Certificate;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use setasign\Fpdi\Tcpdf\Fpdi;

class PdfSignatureService
{
    private const BASE_STAMP_WIDTH_MM = 68.0;
    private const BASE_STAMP_HEIGHT_MM = 22.0;
    private const BASE_QR_SIZE_MM = 18.0;
    private const MIN_QR_SIZE_MM = 12.0;

    public function signPdf(
        string $pdfPath,
        Certificate $certificate,
        string $password,
        ?int $pageNum = null,
        ?float $posX = null,
        ?float $posY = null,
        ?string $signatureImageBase64 = null,
        float $scale = 1.0,
        array $stamps = []
    ): string {
        $fullCertPath = Storage::disk('local')->path($certificate->certificate_path);
        $fullOriginalPath = Storage::disk('local')->path($pdfPath);

        if (! file_exists($fullCertPath)) {
            throw new RuntimeException('El archivo de firma no existe en el servidor.');
        }

        // 1. Extraer certificado y clave del .p12
        $p12Content = file_get_contents($fullCertPath);
        $certs = [];

        if (! openssl_pkcs12_read($p12Content, $certs, $password)) {
            throw new RuntimeException('La contraseña de la firma electrónica es incorrecta.');
        }

        $pemContent = $certs['cert']."\n".$certs['pkey'];
        $tempPemPath = storage_path('app/temp_'.\Str::uuid().'.pem');
        file_put_contents($tempPemPath, $pemContent);

        $tempSigImgPath = null;
        if ($signatureImageBase64) {
            $sigData = explode(',', $signatureImageBase64)[1] ?? $signatureImageBase64;
            $tempSigImgPath = storage_path('app/temp_sig_'.\Str::uuid().'.png');
            file_put_contents($tempSigImgPath, base64_decode($sigData));
        }

        try {
            $signedRelativePath = 'documents/signed/'.\Str::uuid().'.pdf';
            $signedFullPath = Storage::disk('local')->path($signedRelativePath);
            Storage::disk('local')->makeDirectory('documents/signed');

            $pdf = new Fpdi;
            $pdf->SetAutoPageBreak(false, 0);

            // Una única firma criptográfica PAdES protege todo el PDF
            $pdf->setSignature(
                'file://'.$tempPemPath,
                'file://'.$tempPemPath,
                '',
                '',
                2,
                ['Location' => 'Ecuador', 'Reason' => 'Firma Electronica de Documento']
            );

            $pageCount = $pdf->setSourceFile($fullOriginalPath);

            // Respaldo: si no llegó arreglo $stamps, usar los parámetros individuales
            if (empty($stamps)) {
                $stamps = [[
                    'page'  => $pageNum ?? $pageCount,
                    'x'     => $posX,
                    'y'     => $posY,
                    'scale' => $scale,
                ]];
            }

            $appearanceRegistered = false;

            for ($pageNo = 1; $pageNo <= $pageCount; $pageNo++) {
                $templateId = $pdf->importPage($pageNo);
                $size = $pdf->getTemplateSize($templateId);

                $pdf->AddPage($size['orientation'], [$size['width'], $size['height']]);
                $pdf->useTemplate($templateId);

                foreach ($stamps as $stamp) {
                    $stampPage = isset($stamp['page']) ? (int) $stamp['page'] : $pageCount;

                    if ($stampPage === $pageNo) {
                        $this->drawSignatureStamp(
                            pdf: $pdf,
                            certificate: $certificate,
                            pageWidth: $size['width'],
                            pageHeight: $size['height'],
                            posX: isset($stamp['x']) ? (float) $stamp['x'] : null,
                            posY: isset($stamp['y']) ? (float) $stamp['y'] : null,
                            sigImagePath: $tempSigImgPath,
                            scale: isset($stamp['scale']) ? (float) $stamp['scale'] : 1.0,
                            registerAppearance: ! $appearanceRegistered
                        );

                        $appearanceRegistered = true;
                    }
                }
            }

            $pdf->Output($signedFullPath, 'F');

            return $signedRelativePath;

        } finally {
            if (file_exists($tempPemPath)) {
                unlink($tempPemPath);
            }
            if ($tempSigImgPath && file_exists($tempSigImgPath)) {
                unlink($tempSigImgPath);
            }
        }
    }

    private function drawSignatureStamp(
        Fpdi $pdf,
        Certificate $certificate,
        float $pageWidth,
        float $pageHeight,
        ?float $posX,
        ?float $posY,
        ?string $sigImagePath,
        float $scale = 1.0,
        bool $registerAppearance = true
    ): void {
        $pdf->SetAutoPageBreak(false, 0);

        $clampedScale = max(0.66, min(1.35, $scale));

        $stampWidth = round(self::BASE_STAMP_WIDTH_MM * $clampedScale, 2);
        $stampHeight = round(self::BASE_STAMP_HEIGHT_MM * $clampedScale, 2);
        $qrSize = max(self::MIN_QR_SIZE_MM, round(self::BASE_QR_SIZE_MM * $clampedScale, 2));

        $x = (! is_null($posX) && $posX >= 0) ? $posX : ($pageWidth - $stampWidth - 10);
        $y = (! is_null($posY) && $posY >= 0) ? $posY : ($pageHeight - $stampHeight - 10);

        if (($x + $stampWidth) > $pageWidth) {
            $x = max(0.0, $pageWidth - $stampWidth - 2);
        }
        if (($y + $stampHeight) > $pageHeight) {
            $y = max(0.0, $pageHeight - $stampHeight - 2);
        }

        if ($sigImagePath && file_exists($sigImagePath)) {
            $pdf->Image(
                $sigImagePath,
                $x + (2 * $clampedScale),
                $y + (2 * $clampedScale),
                round(20 * $clampedScale, 2),
                0,
                'PNG'
            );
        }

        $qrY = $y + (($stampHeight - $qrSize) / 2);

        $qrContent = "FIRMADO POR: {$certificate->name}\nSERIAL: {$certificate->serial_number}\nFECHA: ".now()->toDateTimeString();
        $pdf->write2DBarcode($qrContent, 'QRCODE,H', $x, $qrY, $qrSize, $qrSize);

        $gap = round(2.0 * $clampedScale, 2);
        $textX = $x + $qrSize + $gap;
        $textWidth = max(10.0, $stampWidth - $qrSize - $gap);

        $rawName = $certificate->subject['CN'] ?? $certificate->name;
        $fullName = mb_strtoupper(trim($rawName), 'UTF-8');

        $smallFont = max(5.0, round(6.5 * $clampedScale, 1));
        $baseNameFont = (mb_strlen($fullName) > 30) ? 7.5 : 8.5;
        $nameFont = max(6.0, round($baseNameFont * $clampedScale, 1));

        $pdf->SetFont('courier', '', $smallFont);
        $pdf->SetTextColor(80, 80, 80);
        $pdf->SetXY($textX, $qrY);
        $pdf->Cell($textWidth, 3.0 * $clampedScale, 'Firmado electrónicamente por:', 0, 1, 'L', false, '', 1);

        $pdf->SetFont('courier', 'B', $nameFont);
        $pdf->SetTextColor(0, 0, 0);
        $pdf->SetXY($textX, $qrY + round(3.3 * $clampedScale, 2));
        $pdf->MultiCell($textWidth, round(3.4 * $clampedScale, 2), $fullName, 0, 'L');

        $pdf->SetFont('courier', '', $smallFont);
        $pdf->SetTextColor(80, 80, 80);
        $pdf->SetXY($textX, $qrY + $qrSize - round(2.8 * $clampedScale, 2));
        $pdf->Cell($textWidth, 2.8 * $clampedScale, 'Validar únicamente con TuFirmaEC', 0, 1, 'L', false, '', 1);

        if ($registerAppearance) {
            $pdf->setSignatureAppearance($x, $y, $stampWidth, $stampHeight);
        }
    }
}
