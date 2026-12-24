<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\Markdown;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class PreviewController extends Controller
{
    /** Pratinjau memakai pengubah Markdown yang sama persis dengan situs publik. */
    public function __invoke(Request $request): JsonResponse
    {
        abort_unless(Gate::any(['posts.create', 'posts.update', 'pages.create', 'pages.update']), 403);

        $data = $request->validate(['content' => ['nullable', 'string', 'max:200000']]);

        return response()->json(['html' => Markdown::toHtml($data['content'] ?? '')]);
    }
}
