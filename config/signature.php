<?php

return [
    'ca_common_name'  => env('SIGNATURE_CA_CN', 'AUTORIDAD DE CERTIFICACION MI EMPRESA S.A.S.'),
    'ca_organization' => env('SIGNATURE_CA_ORG', 'MI EMPRESA S.A.S.'),
    'ca_country'      => env('SIGNATURE_CA_COUNTRY', 'EC'),
    'ca_validity_days'=> (int) env('SIGNATURE_CA_DAYS', 3650),
    'openssl_conf'     => env('OPENSSL_CONF'),
];
