<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\Attributes\FailOnUnknownFields;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Validasi ketat untuk daftar tulisan API: hanya parameter yang dikenal,
 * batas panjang, nomor halaman terbatas, dan ukuran halaman dari daftar resmi.
 */
#[FailOnUnknownFields]
class PostListRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Hanya string kueri yang divalidasi — isi body diabaikan sepenuhnya.
     */
    public function validationData(): array
    {
        return $this->query();
    }

    /**
     * Atribut FailOnUnknownFields hanya memeriksa body JSON; untuk permintaan
     * GET, kunci kueri yang tidak dikenal juga harus ditolak.
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $allowed = array_keys($this->rules());

                foreach (array_keys($this->query()) as $key) {
                    if (! in_array((string) $key, $allowed, true)) {
                        $validator->errors()->add((string) $key, 'Parameter tidak dikenal.');
                    }
                }
            },
        ];
    }

    public function rules(): array
    {
        $perPageOptions = array_map('strval', (array) config('api.per_page.options', [10, 25, 50]));

        return [
            'q' => [
                'nullable',
                'string',
                'max:'.(int) config('api.max_query_length', 100),
                'not_regex:/[\x00-\x1F\x7F]/',
            ],
            'category' => [
                'nullable',
                'string',
                'max:100',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
            ],
            'page' => [
                'nullable',
                'integer',
                'min:1',
                'max:'.(int) config('api.max_page', 1000),
            ],
            'per_page' => [
                'nullable',
                'integer',
                Rule::in($perPageOptions),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'q.not_regex' => 'Kata kunci mengandung karakter yang tidak diizinkan.',
            'category.regex' => 'Slug kategori tidak valid.',
        ];
    }
}
