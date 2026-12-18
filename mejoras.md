<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:312e81,50:6366f1,100:22d3ee&height=150&section=header&text=Prompt%20de%20mejoras&fontColor=ffffff&fontSize=38&fontAlignY=38&desc=Firma-electronica%20%C2%B7%2025%20tareas%20ordenadas%20por%20prioridad&descSize=16&descAlignY=60&animation=fadeIn" alt="Prompt de mejoras" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/%F0%9F%94%B4%20Cr%C3%ADticas-5-EF4444?style=for-the-badge&labelColor=0F172A" alt="Críticas" />
  <img src="https://img.shields.io/badge/%E2%9A%96%EF%B8%8F%20Legal-4-F59E0B?style=for-the-badge&labelColor=0F172A" alt="Legal" />
  <img src="https://img.shields.io/badge/%F0%9F%94%92%20Seguridad-6-6366F1?style=for-the-badge&labelColor=0F172A" alt="Seguridad" />
  <img src="https://img.shields.io/badge/%E2%9C%8D%EF%B8%8F%20Firma-4-22D3EE?style=for-the-badge&labelColor=0F172A" alt="Firma" />
  <img src="https://img.shields.io/badge/%E2%9C%85%20Calidad-4-84CC16?style=for-the-badge&labelColor=0F172A" alt="Calidad" />
  <img src="https://img.shields.io/badge/%E2%9C%A8%20Opcional-2-64748B?style=for-the-badge&labelColor=0F172A" alt="Opcional" />
</p>

> [!TIP]
> **Cómo usarlo:** copia todo lo que está debajo de la línea y pégalo en Claude Code (o en un chat con el repositorio adjunto). Pídele que avance bloque por bloque.

---

Eres un ingeniero senior de Laravel y seguridad. Trabaja sobre el repositorio **Firma-electronica** (Laravel 12, Inertia + React, TCPDF/FPDI, OpenSSL). El objetivo es dejar el proyecto listo para venderse como una **plataforma que firma y verifica PDF con certificados de entidades acreditadas** (no como emisor de certificados con validez legal).

## Reglas de trabajo

- Antes de cambiar código, lee los archivos relevantes y haz un plan corto.
- Haz cambios pequeños, un commit por tarea, con mensajes claros.
- Después de cada tarea ejecuta `composer test` y `./vendor/bin/pint`.
- No inventes funcionalidades legales ni afirmes que algo tiene validez legal. Si dudas, deja un `TODO` y avísame.
- Todo texto de interfaz y mensajes de error en español.

## Tareas, en este orden

### 1. Correcciones críticas
1. **Archivo duplicado:** `app/Services/ElectronicSignature/SignatureService.php` declara la clase `PdfSignatureService`, igual que `PdfSignatureService.php`. Elimina el archivo viejo y comprueba que nada lo usa.
2. **Número de serie:** en `CertificateService::generateClientPkcs12()` el certificado se firma con un entero de 32 bits (`$serialInt`), pero a la base de datos se guarda `'0x'.$hexSerial` (128 bits). Genera un serial de 128 bits positivo, úsalo en `openssl_csr_sign` y guarda ese mismo valor. Verifica con `openssl_x509_parse` que coinciden.
3. **Rutas rotas:** `Route::resource('certificates', ...)` expone `show`, `edit` y `update` sin implementar. Limita con `->only(['index','create','store','destroy'])`.
4. **Contraseña del certificado:** sube el mínimo de `min:4` a `min:10` en `CertificateController::generate` y revisa `StoreCertificateRequest`.
5. **Archivos temporales con claves:** `PdfSignatureService` escribe un `.pem` con la clave privada en `storage/app/`. Muévelo a un directorio temporal con permisos `0600`, bórralo siempre en `finally` y registra un comando artisan que limpie restos.

### 2. Honestidad legal en el producto
6. Quita del sello del PDF el texto "Validar únicamente con TuFirmaEC". Sustitúyelo por un texto neutro configurable en `config/signature.php`.
7. Añade a `config/signature.php` un flag `allow_test_certificates` (por defecto `false` en producción). Si está desactivado, oculta y bloquea la ruta `certificates.generate`.
8. Cuando un documento se firme con un certificado generado por la CA interna, estampa en el PDF una marca visible "SOLO PRUEBAS – SIN VALIDEZ LEGAL".
9. Agrega una nota en la pantalla de certificados que explique que se necesita un certificado de una entidad acreditada para tener validez legal.

### 3. Seguridad
10. Cifra con contraseña la clave privada de la CA interna (`openssl_pkey_export` con passphrase tomada de `.env`) y no la dejes legible por el servidor web.
11. Cifra los `.p12` guardados en disco con `Crypt` o una clave por usuario, y descifra solo en memoria al firmar.
12. Añade límite de intentos (`RateLimiter`) a la ruta de firma y a la de verificación de certificado, para evitar fuerza bruta de contraseñas del `.p12`.
13. Registra un log de auditoría (usuario, certificado, documento, IP, fecha) cada vez que se firma. Crea la migración y el modelo.
14. Valida que el archivo subido sea realmente un PDF (cabecera `%PDF-`), no solo la extensión.
15. Revisa `.gitignore` y asegúrate de que `storage/app/private/`, `*.p12`, `*.pfx` y `*.key` nunca se versionen.

### 4. Firma y verificación
16. En `PdfVerificationService`, valida la **cadena de confianza** contra un almacén de CAs configurable (carpeta `storage/app/trusted-cas/`), y devuelve estados claros: *válida y de confianza*, *íntegra pero CA desconocida*, *documento modificado*, *certificado vencido*.
17. Añade verificación de revocación por **OCSP/CRL** cuando el certificado tenga esas extensiones.
18. Integra un cliente de **sello de tiempo (TSA, RFC 3161)** con URL configurable en `.env`, y úsalo al firmar. Si la TSA falla, que el usuario lo vea claramente.
19. Evalúa si TCPDF alcanza para PAdES-B-T. Si no, propón (sin implementar aún) una alternativa y explícame ventajas y costos.

### 5. Calidad y pruebas
20. Escribe pruebas (PHPUnit) para: importar `.p12` válido e inválido, firmar un PDF, verificar un PDF firmado, detectar un PDF alterado, y autorización (un usuario no puede ver certificados ni documentos de otro).
21. Unifica la marca: hoy hay valores por defecto con "AQUARUTATECH S.A.S." y "MI EMPRESA S.A.S.". Deja un único valor configurable en `config/signature.php`.
22. Cambia `APP_LOCALE` a `es` en `.env.example`, `APP_DEBUG=false` y documenta las variables nuevas.
23. Actualiza `README.md` marcando como hechas las tareas completadas en la hoja de ruta.

### 6. Opcional, solo si hay tiempo
24. Firma de XML con **XAdES-BES** para facturas electrónicas del SRI de Ecuador (esquema, certificado, referencia, `SignedProperties`). Primero propón el diseño.
25. Integración con la API de una entidad de certificación acreditada. Primero propón opciones y qué datos necesitas de mi parte.

## Entrega

Al terminar cada bloque, dime en pocas líneas qué cambiaste, qué pruebas pasaron y qué queda pendiente o requiere una decisión mía. No avances al siguiente bloque si las pruebas fallan.
