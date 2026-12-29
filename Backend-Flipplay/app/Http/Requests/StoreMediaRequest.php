<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMediaRequest extends FormRequest
{
    // Wajib diubah jadi true agar request diizinkan masuk
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // Mengambil ID media dari URL saat proses PATCH / PUT (update)
        $mediaId = $this->route('media')?->id;

        if ($this->isMethod('PATCH')) {
            return [
                'title' => ['sometimes', 'required', 'string', 'max:255', Rule::unique('media', 'title')->ignore($mediaId)],
                'type' => 'sometimes|required|string|max:100',
                'genre' => 'sometimes|required|string|max:100',
                'release_year' => 'sometimes|nullable|integer|min:1900|max:2030',
                'description' => 'sometimes|nullable|string',
                'thumbnail' => 'sometimes|nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            ];
        }

        if ($this->isMethod('PUT')) {
            return [
                'title' => ['required', 'string', 'max:255', Rule::unique('media', 'title')->ignore($mediaId)],
                'type' => 'required|string|max:100',
                'genre' => 'required|string|max:100',
                'release_year' => 'nullable|integer|min:1900|max:2030',
                'description' => 'nullable|string',
                'thumbnail' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            ];
        }

        // Aturan untuk POST (tambah data baru)
        return [
            'title' => 'required|string|max:255|unique:media,title',
            'type' => 'required|string|max:100',
            'genre' => 'required|string|max:100',
            'release_year' => 'nullable|integer|min:1900|max:2030',
            'description' => 'nullable|string',
            'thumbnail' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Judul media wajib diisi.',
            'title.unique' => 'Judul media sudah terdaftar.',
            'title.max' => 'Judul media maksimal 255 karakter.',
            'type.required' => 'Jenis media wajib diisi.',
            'genre.required' => 'Genre media wajib diisi.',
            'release_year.integer' => 'Tahun rilis harus berupa angka.',
            'release_year.min' => 'Tahun rilis minimal 1900.',
            'release_year.max' => 'Tahun rilis maksimal 2030.',
            'thumbnail.image' => 'File thumbnail harus berupa gambar.',
            'thumbnail.mimes' => 'Format gambar harus jpg, jpeg, png, atau webp.',
            'thumbnail.max' => 'Ukuran file gambar maksimal 2 MB.',
        ];
    }
}
