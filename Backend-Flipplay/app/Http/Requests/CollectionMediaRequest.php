<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CollectionMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        $targetUser = $this->route('user');

        return $this->user() !== null
            && $targetUser !== null
            && (int) $this->user()->id === (int) $targetUser->id;
    }

    public function rules(): array
    {
        return [
            'media_id' => 'required|integer|exists:media,id',
        ];
    }

    public function messages(): array
    {
        return [
            'media_id.required' => 'ID media wajib diisi.',
            'media_id.integer' => 'ID media harus berupa angka.',
            'media_id.exists' => 'Media tidak ditemukan.',
        ];
    }
}
