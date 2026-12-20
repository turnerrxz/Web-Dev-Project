<?php
declare(strict_types=1);

// XAMPP defaults. Set environment variables or edit these four values locally.
const DB_HOST = '127.0.0.1';
const DB_NAME = 'community_portal';
const DB_USER = 'root';
const DB_PASS = '';

function db(): PDO
{
    static $pdo;
    if (!$pdo) {
        $pdo = new PDO(
            'mysql:host=' . (getenv('RESICARE_DB_HOST') ?: DB_HOST)
                . ';dbname=' . (getenv('RESICARE_DB_NAME') ?: DB_NAME) . ';charset=utf8mb4',
            getenv('RESICARE_DB_USER') ?: DB_USER,
            getenv('RESICARE_DB_PASS') ?: DB_PASS,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
             PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
             PDO::ATTR_EMULATE_PREPARES => false]
        );
    }
    return $pdo;
}

function upload_directory(): string
{
    // With XAMPP's htdocs document root this becomes C:/xampp/resicare_private_uploads.
    $directory = getenv('RESICARE_UPLOAD_DIR')
        ?: dirname($_SERVER['DOCUMENT_ROOT']) . '/resicare_private_uploads';
    if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) {
        throw new RuntimeException('Cannot create the upload directory.');
    }
    return $directory;
}

function ini_bytes(string $value): int
{
    $number = (int)$value;
    $unit = strtolower(substr(trim($value), -1));
    $powers = ['k' => 1024, 'm' => 1048576, 'g' => 1073741824];
    return $number * ($powers[$unit] ?? 1);
}

function upload_limit(): int
{
    $limits = [50 * 1048576, ini_bytes(ini_get('upload_max_filesize')),
        ini_bytes(ini_get('post_max_size'))];
    return min(array_filter($limits, fn(int $limit): bool => $limit > 0));
}

