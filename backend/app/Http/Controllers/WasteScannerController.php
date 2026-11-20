<?php

namespace App\Http\Controllers;

use App\Services\WasteScannerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WasteScannerController extends Controller
{
    protected WasteScannerService $scannerService;

    public function __construct(WasteScannerService $scannerService)
    {
        $this->scannerService = $scannerService;
    }

    /**
     * Get pre-configured testing samples for 1-click inspection
     */
    public function getSamples(): JsonResponse
    {
        $samples = $this->scannerService->getCuratedSamples();
        return response()->json([
            'success' => true,
            'data' => $samples,
        ]);
    }

    /**
     * Scan and inspect waste eligibility via camera capture, upload, or sample
     */
    public function scan(Request $request): JsonResponse
    {
        $sampleId = $request->input('sample_id');
        $imageBase64 = $request->input('image_base64');
        $mimeType = $request->input('mime_type', 'image/jpeg');

        // Check if an uploaded image file was sent
        if ($request->hasFile('image')) {
            $file = $request->file('image');
            $mimeType = $file->getMimeType() ?: 'image/jpeg';
            $fileData = file_get_contents($file->getRealPath());
            $imageBase64 = base64_encode($fileData);
        }

        if (empty($sampleId) && empty($imageBase64)) {
            return response()->json([
                'success' => false,
                'message' => 'Silakan ambil foto lewat kamera, unggah gambar, atau pilih salah satu sampel uji coba.',
            ], 422);
        }

        $result = $this->scannerService->analyze([
            'sample_id' => $sampleId,
            'image_base64' => $imageBase64,
            'mime_type' => $mimeType,
        ]);

        return response()->json($result, ($result['success'] ?? false) ? 200 : 400);
    }
}
