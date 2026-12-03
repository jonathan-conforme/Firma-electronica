<?php

namespace App\Services\ElectronicSignature;

use App\Models\Certificate;
use Illuminate\Support\Facades\Storage;
use setasign\Fpdi\Tcpdf\Fpdi;
use RuntimeException;

class PdfSignatureService
{
    public function signPdf(
        string $pdfPath,
        Certificate $certificate,
        string $password,
        ?int $pageNum = null,
        ?float $posX = null,
        ?float $posY = null,
        ?string $signatureImageBase64 = null
    ): string {
        $fullCertPath = Storage::disk('local')->path($certificate->certificate_path);
        $fullOriginalPath = Storage::disk('local')->path($pdfPath);

        if (! file_exists($fullCertPath)) {
            throw new RuntimeException('El archivo de firma no existe en el servidor.');
        }

        // 1. Extraer certificado y clave del .p12
        $p12Content = file_get_contents($fullCertPath);$certs = [];

        if (! openssl_pkcs12_read($p12Content, $certs,$password)) {
            throw new RuntimeException('La contraseña de la firma electrónica es incorrecta.');
        }

        $pemContent =$certs['cert'] . "\n" . $certs['pkey'];$tempPemPath = storage_path('app/temp_' . \Str::uuid() . '.pem');
        file_put_contents($tempPemPath,$pemContent);

        // Procesar imagen del trazo/garabato si existe
        $tempSigImgPath = null;
        if ($signatureImageBase64) {$sigData = explode(',', $signatureImageBase64)[1] ?? $signatureImageBase64;
            $tempSigImgPath = storage_path('app/temp_sig_' . \Str::uuid() . '.png');
            file_put_contents($tempSigImgPath, base64_decode($sigData));
        }

        try {
            $signedRelativePath = 'documents/signed/' . \Str::uuid() . '.pdf';
            $signedFullPath = Storage::disk('local')->path($signedRelativePath);
            Storage::disk('local')->makeDirectory('documents/signed');

            $pdf = new Fpdi();$pdf->SetAutoPageBreak(false);

            // Firma digital criptográfica PAdES
            $pdf->setSignature(
                'file://' . $tempPemPath,
                'file://' . $tempPemPath,
                '',
                '',
                2,
                ['Location' => 'Ecuador', 'Reason' => 'Firma Electronica de Documento']
            );

            $pageCount =$pdf->setSourceFile($fullOriginalPath);$targetPage = $pageNum ?? $pageCount; // Si no se especifica, usa la última

            for ($pageNo = 1; $pageNo <= $pageCount; $pageNo++) {
                $templateId =$pdf->importPage($pageNo);$size = $pdf->getTemplateSize($templateId);

                $pdf->AddPage($size['orientation'], [$size['width'],$size['height']]);
                $pdf->useTemplate($templateId);

                // Estampar únicamente en la página elegida
                if ($pageNo ===$targetPage) {
                    $this->drawSignatureStamp($pdf, 
                        $certificate,$size['width'], 
                        $size['height'],$posX, 
                        $posY,$tempSigImgPath
                    );
                }
            }

            $pdf->Output($signedFullPath, 'F');
            return $signedRelativePath;

        } finally {
            if (file_exists($tempPemPath)) unlink($tempPemPath);
            if ($tempSigImgPath && file_exists($tempSigImgPath)) unlink($tempSigImgPath);
        }
    }

    private function drawSignatureStamp(
        Fpdi $pdf, 
        Certificate $certificate, 
        float $pageWidth, 
        float $pageHeight, 
        ?float $posX, 
        ?float $posY,
        ?string $sigImagePath
    ): void {
        $stampWidth = 85;
        $stampHeight = 28;

        // Si no se pasaron coordenadas, colocar en la esquina inferior derecha
        $x =$posX ?? ($pageWidth -$stampWidth - 10);
        $y =$posY ?? ($pageHeight -$stampHeight - 10);

        // Marco del estampado
        $pdf->SetLineWidth(0.3);$pdf->SetDrawColor(203, 213, 225); // Slate-300
        $pdf->SetFillColor(255, 255, 255);$pdf->Rect($x,$y, $stampWidth,$stampHeight, 'DF');

        // 1. Dibujar Firma Trazada / Garabato (si existe)
        if ($sigImagePath && file_exists($sigImagePath)) {
            $pdf->Image($sigImagePath, $x + 2,$y + 2, 25, 0, 'PNG');
        }

        // 2. Dibujar Código QR Nativo de TCPDF
        $qrContent = "FIRMADO POR: {$certificate->name}\nSERIAL: {$certificate->serial_number}\nFECHA: " . now()->toDateTimeString();
        $pdf->write2DBarcode($qrContent,
            'QRCODE,H',
            $x + 28,$y + 2,
            16,
            16
        );

        // 3. Dibujar Texto e Información del Firmante
        $pdf->SetFont('helvetica', 'B', 7);$pdf->SetTextColor(30, 41, 59); // Slate-800
        $pdf->SetXY($x + 46, $y + 2);$pdf->Cell(0, 0, 'FIRMADO DIGITALMENTE', 0, 1);

        $pdf->SetFont('helvetica', '', 6);$pdf->SetXY($x + 46,$y + 6);
        $pdf->Cell(0, 0, \Str::limit($certificate->name, 22), 0, 1);

        $pdf->SetXY($x + 46,$y + 10);
        $pdf->Cell(0, 0, 'Serial: ' . \Str::limit($certificate->serial_number ?? 'N/A', 18), 0, 1);

        $pdf->SetXY($x + 46, $y + 14);$pdf->Cell(0, 0, 'Fecha: ' . now()->format('Y-m-d H:i'), 0, 1);

        // Asociar la firma PAdES con el área gráfica
        $pdf->setSignatureAppearance($x,$y, $stampWidth,$stampHeight);
    }
}