<!-- ══════════════════ CABECERA ══════════════════ -->
<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:312e81,50:6366f1,100:22d3ee&height=190&section=header&text=Firma%20Electr%C3%B3nica&fontColor=ffffff&fontSize=46&fontAlignY=36&desc=Firma%20y%20verificaci%C3%B3n%20de%20PDF%20%C2%B7%20Laravel%20%2B%20React%20%2B%20OpenSSL&descSize=17&descAlignY=58&animation=fadeIn" alt="Firma Electrónica — firma y verificación de PDF" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Laravel-12-FF2D20?style=for-the-badge&logo=laravel&logoColor=white&labelColor=0F172A" alt="Laravel 12" />
  <img src="https://img.shields.io/badge/PHP-8.2+-777BB4?style=for-the-badge&logo=php&logoColor=white&labelColor=0F172A" alt="PHP 8.2+" />
  <img src="https://img.shields.io/badge/React-Inertia%202-61DAFB?style=for-the-badge&logo=react&logoColor=0F172A&labelColor=0F172A" alt="React + Inertia" />
  <img src="https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white&labelColor=0F172A" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/SQLite-por%20defecto-003B57?style=for-the-badge&logo=sqlite&logoColor=white&labelColor=0F172A" alt="SQLite" />
  <img src="https://img.shields.io/badge/OpenSSL-PKCS%2312-721412?style=for-the-badge&logo=openssl&logoColor=white&labelColor=0F172A" alt="OpenSSL PKCS#12" />
</p>

<p align="center">
  <a href="#-instalación"><img src="https://img.shields.io/badge/%F0%9F%9A%80%20Instalar-6366F1?style=for-the-badge&labelColor=0F172A" alt="Instalar" /></a>
  <a href="#-aviso-legal"><img src="https://img.shields.io/badge/%E2%9A%96%EF%B8%8F%20Aviso%20legal-F59E0B?style=for-the-badge&labelColor=0F172A" alt="Aviso legal" /></a>
  <a href="#-hoja-de-ruta"><img src="https://img.shields.io/badge/%F0%9F%97%BA%20Hoja%20de%20ruta-22D3EE?style=for-the-badge&labelColor=0F172A" alt="Hoja de ruta" /></a>
  <a href="https://github.com/jonathan-conforme/Firma-electronica/issues"><img src="https://img.shields.io/badge/%F0%9F%97%82%20Issues-312E81?style=for-the-badge&logo=github&logoColor=white&labelColor=0F172A" alt="Issues" /></a>
</p>

---

<!-- ══════════════════ INTRO ══════════════════ -->
<h3 align="center">Sube un PDF, elígele tu certificado digital y descárgalo firmado.<br />Después, verifica cualquier documento o certificado desde el mismo panel.</h3>

<p align="center">
  Importa tu <code>.p12</code> / <code>.pfx</code>, estampa un sello visual con QR y firma manuscrita,<br />
  e incrusta la firma criptográfica dentro del PDF.
</p>

<p align="center">
  <sub>Gestión de certificados · Firma con sello visual · Verificación de PDF y certificados · Autorización por usuario</sub>
</p>

<br />

<!-- ══════════════════ TRES CAMINOS ══════════════════ -->
<table align="center">
  <tr>
    <td align="center" width="33%">
      <img src="https://img.shields.io/badge/-Certificados-6366F1?style=for-the-badge&logo=letsencrypt&logoColor=white" alt="" /><br /><br />
      <b>Importa el tuyo</b><br />
      <code>.p12</code> · <code>.pfx</code><br /><br />
      <sub>Valida contraseña y vigencia<br />antes de guardarlo</sub>
    </td>
    <td align="center" width="33%">
      <img src="https://img.shields.io/badge/-Firmar-22D3EE?style=for-the-badge&logo=adobeacrobatreader&logoColor=0F172A" alt="" /><br /><br />
      <b>Sello visual + firma</b><br />
      QR · trazo manuscrito · varios sellos<br /><br />
      <sub>Posición y tamaño a tu gusto<br />sobre la vista previa del PDF</sub>
    </td>
    <td align="center" width="33%">
      <img src="https://img.shields.io/badge/-Verificar-312E81?style=for-the-badge&logo=checkmarx&logoColor=white" alt="" /><br /><br />
      <b>Analiza PDF y certificados</b><br />
      <code>ByteRange</code> · X.509<br /><br />
      <sub>Revisa quién firmó, cuándo<br />y si el certificado está vigente</sub>
    </td>
  </tr>
</table>

<br />

---

<!-- ══════════════════ AVISO LEGAL ══════════════════ -->

## <img src="https://img.shields.io/badge/-%E2%9A%96%EF%B8%8F-F59E0B?style=flat-square&labelColor=0F172A" alt="" />&nbsp; Aviso legal

> [!WARNING]
> **Este software no es una Entidad de Certificación.**
> El modo «certificado de pruebas» emite certificados con una CA propia **sin acreditación**: esas firmas **no tienen validez legal** y Adobe Acrobat o los validadores oficiales las mostrarán como «no confiables».

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>❌ Sin validez legal</h4>
      <p>Firmar con un certificado generado desde la opción <b>Generar certificado de prueba</b>. Sirve solo para desarrollo y demostraciones.</p>
    </td>
    <td width="50%" valign="top">
      <h4>✅ Con validez legal</h4>
      <p>Firmar con un <b>certificado emitido por una Entidad de Certificación acreditada</b> de tu país (en Ecuador, acreditadas por la ARCOTEL) e <b>importado</b> en la plataforma.</p>
    </td>
  </tr>
</table>

> Consulta con un abogado antes de comercializar el producto en tu jurisdicción.

<br />

---

<!-- ══════════════════ 01 CARACTERÍSTICAS ══════════════════ -->

## <img src="https://img.shields.io/badge/-01-6366F1?style=flat-square&labelColor=0F172A" alt="" />&nbsp; Qué incluye

| | Función | Detalle |
| :-: | --- | --- |
| 🔐 | **Cuentas** | Registro, inicio de sesión y verificación de correo (Laravel Breeze). |
| 📥 | **Importar certificados** | `.p12` / `.pfx`, con comprobación de contraseña y vigencia. |
| 🧪 | **Certificados de prueba** | Emitidos por una CA interna. Solo para desarrollo. |
| ✍️ | **Firmar PDF** | Firma criptográfica incrustada y sello visual con QR y firma manuscrita opcional. |
| 📍 | **Sellos configurables** | Elige página, posición y escala; admite varios sellos por documento. |
| 🔎 | **Verificar PDF** | Lee `ByteRange`, extrae el certificado y analiza al firmante. |
| 🪪 | **Verificar certificados** | Sube un `.p12` / `.pfx` y revisa su contenido y vigencia. |
| 📊 | **Dashboard** | Métricas de certificados y documentos. |
| ⬇️ | **Descargas** | Documento original y documento firmado. |
| 🛡️ | **Autorización** | Políticas: cada usuario solo ve sus certificados y documentos. |

<br />

---

<!-- ══════════════════ 02 STACK ══════════════════ -->

## <img src="https://img.shields.io/badge/-02-22D3EE?style=flat-square&labelColor=0F172A" alt="" />&nbsp; Stack tecnológico

<table>
  <tr>
    <td width="33%" valign="top">
      <h4>Backend</h4>
      <p>PHP 8.2+ · Laravel 12<br />Sanctum · Breeze<br />Extensión OpenSSL</p>
    </td>
    <td width="33%" valign="top">
      <h4>Frontend</h4>
      <p>React · Inertia.js 2<br />Vite · Tailwind CSS<br />Componentes estilo shadcn/ui · Ziggy</p>
    </td>
    <td width="33%" valign="top">
      <h4>PDF y datos</h4>
      <p>TCPDF · FPDI · FPDF<br />SQLite (por defecto)<br />MySQL / PostgreSQL configurables</p>
    </td>
  </tr>
</table>

<br />

---

<!-- ══════════════════ 03 INSTALACIÓN ══════════════════ -->

## <img src="https://img.shields.io/badge/-03-312E81?style=flat-square&labelColor=0F172A" alt="" />&nbsp; Instalación

**Requisitos:** PHP 8.2+ con `openssl`, `mbstring`, `gd`, `fileinfo` y el driver de tu base de datos (`pdo_sqlite` por defecto) · Composer 2 · Node.js 18+ y npm.

```bash
git clone https://github.com/jonathan-conforme/Firma-electronica.git
cd Firma-electronica

# Dependencias, .env, clave de la app, migraciones y build
composer run setup
```

<details>
<summary><b>Prefiero hacerlo paso a paso</b></summary>

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite      # si usas SQLite
php artisan migrate
npm install
npm run build
```

</details>

**Desarrollo con recarga en caliente:**

```bash
composer run dev
```

Levanta servidor, cola, logs y Vite a la vez. La app queda en **http://localhost:8000**.

<br />

---

<!-- ══════════════════ 04 CONFIGURACIÓN ══════════════════ -->

## <img src="https://img.shields.io/badge/-04-6366F1?style=flat-square&labelColor=0F172A" alt="" />&nbsp; Configuración

Variables del módulo de firma (`config/signature.php`):

| Variable `.env` | Para qué sirve | Por defecto |
| --- | --- | --- |
| `SIGNATURE_CA_CN` | Nombre común de la CA interna (solo pruebas) | `AUTORIDAD DE CERTIFICACION MI EMPRESA S.A.S.` |
| `SIGNATURE_CA_ORG` | Organización de la CA interna | `MI EMPRESA S.A.S.` |
| `SIGNATURE_CA_COUNTRY` | País (ISO, 2 letras) | `EC` |
| `SIGNATURE_CA_DAYS` | Vigencia de la CA, en días | `3650` |
| `OPENSSL_CONF` | Ruta a un `openssl.cnf` propio (útil en Windows) | *(vacío)* |

**Para producción:**

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://tu-dominio.com
APP_LOCALE=es
SESSION_ENCRYPT=true
```

<br />

---

<!-- ══════════════════ 05 USO ══════════════════ -->

## <img src="https://img.shields.io/badge/-05-22D3EE?style=flat-square&labelColor=0F172A" alt="" />&nbsp; Cómo se usa

```mermaid
flowchart LR
    A([Crear cuenta]) --> B[Importar .p12 / .pfx]
    B --> C[Subir PDF]
    C --> D[Elegir certificado y contraseña]
    D --> E[Ubicar el sello en la página]
    E --> F([Descargar PDF firmado])
    F --> G[Verificar documento]
```

1. Crea una cuenta e inicia sesión.
2. En **Certificados**, importa tu `.p12` / `.pfx` (recomendado) o genera uno de prueba.
3. En **Documentos**, sube el PDF, elige el certificado, escribe su contraseña y ubica el sello.
4. Descarga el PDF firmado.
5. En **Verificar**, sube un PDF o un certificado para analizarlo.

<br />

---

<!-- ══════════════════ 06 ESTRUCTURA ══════════════════ -->

## <img src="https://img.shields.io/badge/-06-312E81?style=flat-square&labelColor=0F172A" alt="" />&nbsp; Cómo está organizado

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>Servicios de firma</h4>
      <p>Toda la lógica criptográfica vive en <code>app/Services/ElectronicSignature/</code>. Los controladores solo validan la petición y delegan.</p>
      <p>
        <img src="https://img.shields.io/badge/controller-HTTP-0F172A?style=flat-square" alt="" />
        <img src="https://img.shields.io/badge/service-firma%20y%20verificaci%C3%B3n-0F172A?style=flat-square" alt="" />
        <img src="https://img.shields.io/badge/policy-autorizaci%C3%B3n-0F172A?style=flat-square" alt="" />
      </p>
    </td>
    <td width="50%" valign="top">
      <h4>Frontend con Inertia</h4>
      <p>Las páginas React están en <code>resources/js/</code> y reciben sus datos directamente de los controladores Laravel, sin API REST aparte.</p>
      <p>
        <img src="https://img.shields.io/badge/Pages-Inertia-0F172A?style=flat-square" alt="" />
        <img src="https://img.shields.io/badge/Components-shadcn%2Fui-0F172A?style=flat-square" alt="" />
      </p>
    </td>
  </tr>
</table>

```
app/
  Data/ElectronicSignature/       DTOs (CertificateData)
  Http/
    Controllers/                  Certificate · Document · Verification · Dashboard
    Requests/                     validación de formularios
  Models/                         User · Certificate · Document
  Policies/                       autorización por usuario
  Services/ElectronicSignature/
    CertificateManager.php        importar, generar y descargar certificados
    CertificateService.php        lectura PKCS#12 y emisión de certificados de prueba
    PdfSignatureService.php       firma y sello visual del PDF
    PdfVerificationService.php    verificación de PDF y certificados
config/signature.php              configuración de la CA interna
database/migrations/              certificates · documents · …
resources/js/                     interfaz React (Inertia)
routes/web.php                    rutas de la aplicación
tests/                            pruebas PHPUnit
```

<br />

---

<!-- ══════════════════ 07 SEGURIDAD ══════════════════ -->

## <img src="https://img.shields.io/badge/-07-6366F1?style=flat-square&labelColor=0F172A" alt="" />&nbsp; Seguridad

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>🔒 Antes de producción</h4>
      <ul>
        <li>Usa <b>HTTPS</b>: la contraseña del certificado viaja en cada firma.</li>
        <li>Protege <code>storage/app/private/</code> y haz copias cifradas.</li>
        <li>Desactiva la generación de certificados de prueba.</li>
        <li><code>APP_DEBUG=false</code> siempre.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h4>🚫 Nunca subas al repositorio</h4>
      <ul>
        <li><code>.env</code></li>
        <li>Archivos <code>.p12</code> / <code>.pfx</code></li>
        <li>Claves privadas (<code>*.key</code>) o la carpeta <code>storage/app/private/ca/</code></li>
        <li>Contraseñas o tokens de ningún tipo</li>
      </ul>
    </td>
  </tr>
</table>

<br />

---

<!-- ══════════════════ HOJA DE RUTA ══════════════════ -->

## <img src="https://img.shields.io/badge/-08-22D3EE?style=flat-square&labelColor=0F172A" alt="" />&nbsp; Hoja de ruta

| Estado | Mejora | Por qué importa |
| :-: | --- | --- |
| ⬜ | Sello de tiempo (TSA, RFC 3161) | Fecha de firma certificada, no la del servidor. |
| ⬜ | Revocación OCSP / CRL y cadena de confianza | Saber si un certificado sigue siendo confiable. |
| ⬜ | PAdES-B-T / B-LT | Firma de larga duración. |
| ⬜ | Marca «SOLO PRUEBAS» en certificados autogenerados | Evita confundirlos con firmas válidas. |
| ⬜ | Cifrado de los `.p12` almacenados | Protege las claves de los usuarios. |
| ⬜ | Firma XML con XAdES-BES | Facturación electrónica del SRI. |
| ⬜ | Integración con una Entidad de Certificación acreditada | Emisión de certificados con validez legal. |
| ⬜ | Pruebas automatizadas de firma y verificación | Confianza al desplegar. |

<br />

---

<!-- ══════════════════ PRUEBAS Y LICENCIA ══════════════════ -->

## <img src="https://img.shields.io/badge/-09-312E81?style=flat-square&labelColor=0F172A" alt="" />&nbsp; Pruebas y licencia

```bash
composer test
```

**Licencia:** por definir. Agrega un archivo `LICENSE` antes de distribuir o comercializar el software.

<br />

<p align="center">
  <sub>Construido sobre <a href="https://laravel.com">Laravel</a> (licencia MIT)</sub>
</p>

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:312e81,50:6366f1,100:22d3ee&height=90&section=footer" alt="" />
</p>
