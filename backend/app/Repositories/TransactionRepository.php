<?php

namespace App\Repositories;

class TransactionRepository extends BaseTemporaryRepository
{
    protected string $collectionKey = 'transactions';
    protected string $idPrefix = 'TRX';

    public function findByCustomerId(string $customerId): array
    {
        $transactions = $this->all();
        return array_values(array_filter($transactions, function ($trx) use ($customerId) {
            return isset($trx['customer_id']) && $trx['customer_id'] === $customerId;
        }));
    }

    public function getInitialData(): array
    {
        return [];
    }
}
