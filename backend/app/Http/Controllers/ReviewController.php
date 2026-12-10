<?php

namespace App\Http\Controllers;

use App\Repositories\ReviewRepository;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ReviewController extends Controller
{
    protected ReviewRepository $reviewRepo;

    public function __construct(ReviewRepository $reviewRepo)
    {
        $this->reviewRepo = $reviewRepo;
    }

    /**
     * Get all reviews ordered newest first.
     */
    public function index(): JsonResponse
    {
        $reviews = $this->reviewRepo->all();

        // Sort newest first
        usort($reviews, function ($a, $b) {
            $timeA = isset($a['created_at']) ? strtotime($a['created_at']) : 0;
            $timeB = isset($b['created_at']) ? strtotime($b['created_at']) : 0;
            return $timeB <=> $timeA;
        });

        return response()->json([
            'success' => true,
            'data' => $reviews,
            'total' => count($reviews),
        ]);
    }

    /**
     * Store a newly created review.
     */
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:100',
            'role' => 'nullable|string|max:100',
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'required|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi formulir gagal.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();
        $role = !empty($validated['role']) ? trim($validated['role']) : 'Nasabah SampahPay';

        $review = $this->reviewRepo->create([
            'name' => trim($validated['name']),
            'role' => $role,
            'rating' => (int) $validated['rating'],
            'comment' => trim($validated['comment']),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Terima kasih! Ulasan Anda berhasil dikirimkan.',
            'data' => $review,
        ], 201);
    }
}

