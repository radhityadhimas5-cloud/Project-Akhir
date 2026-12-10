<?php

namespace App\Repositories;

class CustomerRepository extends BaseTemporaryRepository
{
    protected string $collectionKey = 'customers';
    protected string $idPrefix = 'CUST';

    public function getInitialData(): array
    {
        return [];
    }
}
