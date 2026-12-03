<?php

/*
|--------------------------------------------------------------------------
| Pagamentos (fase 1: confirmação manual)
|--------------------------------------------------------------------------
| Dados mostrados ao estudante no checkout. Preencher no .env da organização.
| Numa fase futura, um intermediário de pagamento pode confirmar as encomendas
| automaticamente (webhook) sem alterar a estrutura das encomendas.
*/

return [

    'currency' => env('PAYMENT_CURRENCY', 'AOA'),

    'methods' => [
        'bank_transfer' => [
            'label' => 'Transferência bancária',
            'details' => [
                'bank' => env('PAYMENT_BANK_NAME'),
                'account_holder' => env('PAYMENT_ACCOUNT_HOLDER'),
                'iban' => env('PAYMENT_IBAN'),
            ],
        ],
        'multicaixa_express' => [
            'label' => 'Multicaixa Express',
            'details' => [
                'phone' => env('PAYMENT_MCX_PHONE'),
                'account_holder' => env('PAYMENT_ACCOUNT_HOLDER'),
            ],
        ],
        'paypay' => [
            'label' => 'PayPay',
            'details' => [
                'phone' => env('PAYMENT_PAYPAY_PHONE'),
                'account_holder' => env('PAYMENT_ACCOUNT_HOLDER'),
            ],
        ],
    ],

];
