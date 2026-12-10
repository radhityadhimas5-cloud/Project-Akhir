<?php

namespace App\Repositories;

class ReviewRepository extends BaseTemporaryRepository
{
    protected string $collectionKey = 'reviews';
    protected string $idPrefix = 'REV';

    public function getInitialData(): array
    {
        return [];
    }
}

