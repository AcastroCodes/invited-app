<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EventMemory extends Model
{
    use HasFactory;

    protected $table = 'event_memories';

    protected $fillable = [
        'event_id',
        'file_path',
        'original_name',
        'mime_type',
        'size_bytes',
        'duration_sec',
    ];

    public function event()
    {
        return $this->belongsTo(Event::class);
    }
}
