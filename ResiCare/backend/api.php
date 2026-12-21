<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'path' => '/',
]);
session_start();
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Content-Type: application/json; charset=utf-8');

final class ApiError extends RuntimeException
{
    public int $status;
    public function __construct(string $message, int $status = 422)
    {
        parent::__construct($message);
        $this->status = $status;
    }
}

function respond(array $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode(['ok' => true] + $data, JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function field(array $source, string $name, int $maximum, bool $required = true): string
{
    $value = $source[$name] ?? '';
    if (!is_string($value)) {
        throw new ApiError('Invalid field ' . $name . '.');
    }
    $value = trim($value);
    $length = preg_match_all('/./us', $value);
    if ($length === false || ($required && $value === '') || $length > $maximum) {
        throw new ApiError('Check ' . $name . ' (maximum ' . $maximum . ' characters).');
    }
    return $value;
}

function positive_id(mixed $value): int
{
    $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($id === false) {
        throw new ApiError('A valid record ID is required.');
    }
    return $id;
}

function send_otp_email(string $email, string $code): void
{
    // Local XAMPP testing: check C:\xampp\apache\logs\error.log for the 6-digit code.
    // Replace this with PHPMailer / SMTP when deploying with a live email service.
    error_log('ResiCare OTP for ' . $email . ': ' . $code);
}

function issue_otp(int $userId, string $email): void
{
    $pdo = db();
    // Mark any older unused codes as used.
    $pdo->prepare('UPDATE auth_otps SET used_at=NOW() WHERE user_id=? AND used_at IS NULL')->execute([$userId]);

    $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    $hash = password_hash($code, PASSWORD_DEFAULT);
    
    $query = $pdo->prepare('INSERT INTO auth_otps(user_id,code_hash,expires_at) VALUES(?,?,DATE_ADD(NOW(), INTERVAL 5 MINUTE))');
    $query->execute([$userId, $hash]);

    send_otp_email($email, $code);
}

function current_user(bool $required = true): ?array
{
    $id = $_SESSION['user_id'] ?? 0;
    if ($id) {
        $query = db()->prepare('SELECT id,name,address,email,username,role,profile_picture FROM users WHERE id=?');
        $query->execute([$id]);
        $user = $query->fetch();
        if ($user) {
            $user['photo'] = $user['profile_picture'] ? 'backend/api.php?action=profile-picture' : null;
            unset($user['profile_picture']);
            return $user;
        }
        unset($_SESSION['user_id']);
    }
    if ($required) {
        throw new ApiError('Please log in first.', 401);
    }
    return null;
}

function admin_user(): array
{
    $user = current_user();
    if ($user['role'] !== 'admin') {
        throw new ApiError('Administrator access is required.', 403);
    }
    return $user;
}

function owned_report(int $id, array $user, bool $lock = false): array
{
    $query = db()->prepare('SELECT * FROM reports WHERE id=?' . ($lock ? ' FOR UPDATE' : ''));
    $query->execute([$id]);
    $report = $query->fetch();
    if (!$report || ((int)$report['user_id'] !== (int)$user['id'] && $user['role'] !== 'admin')) {
        throw new ApiError('Report not found.', 404);
    }
    return $report;
}

function report_values(): array
{
    $title = field($_POST, 'title', 180);
    $category = field($_POST, 'category', 30);
    $location = field($_POST, 'location', 255);
    $description = field($_POST, 'description', 10000);
    if (!in_array($category, ['Maintenance', 'Safety', 'Health', 'Community', 'Other'], true)) {
        throw new ApiError('Choose a valid category.');
    }
    return [$title, $category, $location, $description];
}

function report_summary(array $report): array
{
    $report['reference'] = 'RPT-' . substr($report['created_at'], 0, 4) . '-'
        . str_pad((string)$report['id'], 6, '0', STR_PAD_LEFT);
    return $report;
}

function attachments(int $reportId): array
{
    $query = db()->prepare('SELECT id,original_name,mime_type,size_bytes FROM report_attachments WHERE report_id=? ORDER BY id');
    $query->execute([$reportId]);
    $files = $query->fetchAll();
    foreach ($files as &$file) {
        $file['url'] = 'backend/api.php?action=attachment&id=' . $file['id'];
    }
    return $files;
}

function report_details(array $report): array
{
    $report = report_summary($report);
    $report['attachments'] = attachments((int)$report['id']);
    $report['legacy_attachment'] = $report['attachment']
        ? 'backend/api.php?action=legacy-attachment&id=' . $report['id'] : null;
    unset($report['attachment']);
    return $report;
}

function log_status(int $reportId, int $actorId, ?string $previous, string $next, string $note): void
{
    $query = db()->prepare('INSERT INTO report_status_updates(report_id,changed_by,previous_status,new_status,note) VALUES(?,?,?,?,?)');
    $query->execute([$reportId, $actorId, $previous, $next, $note]);
}

// Paths in these two arrays are populated only by the server, never by the client.
$newFiles = [];
$filesToRemove = [];

function save_file(array $file, array $allowedTypes): array
{
    global $newFiles;
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        throw new ApiError('Upload failed. Check the file size and the PHP upload limits.');
    }
    $size = filesize($file['tmp_name']);
    if ($size === false || $size === 0 || $size > upload_limit()) {
        throw new ApiError('The file is empty or exceeds the server upload limit.');
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    if (!isset($allowedTypes[$mime])) {
        throw new ApiError('This file type is not supported.');
    }
    $original = basename(str_replace('\\', '/', (string)$file['name']));
    if (strlen($original) > 255 || !preg_match('//u', $original) || preg_match('/[\x00-\x1F\x7F]/', $original)) {
        throw new ApiError('Use a shorter file name with ordinary characters.');
    }
    $stored = bin2hex(random_bytes(16)) . '.' . $allowedTypes[$mime];
    $path = upload_directory() . '/' . $stored;
    if (!move_uploaded_file($file['tmp_name'], $path)) {
        throw new RuntimeException('Could not store an upload.');
    }
    $newFiles[] = $path;
    chmod($path, 0600);
    return ['original_name' => $original, 'stored_name' => $stored,
        'mime_type' => $mime, 'size_bytes' => $size];
}

function save_report_files(int $reportId, int $existing): void
{
    if (empty($_FILES['attachments'])) {
        return;
    }
    $upload = $_FILES['attachments'];
    if (!is_array($upload['name'])) {
        throw new ApiError('Invalid attachment upload.');
    }
    $count = count($upload['name']);
    if ($existing + $count > 5) {
        throw new ApiError('A report can have at most 5 attachments.');
    }
    $query = db()->prepare('INSERT INTO report_attachments(report_id,original_name,stored_name,mime_type,size_bytes) VALUES(?,?,?,?,?)');
    for ($index = 0; $index < $count; $index++) {
        $file = save_file([
            'name' => $upload['name'][$index], 'tmp_name' => $upload['tmp_name'][$index],
            'error' => $upload['error'][$index],
        ], ['image/jpeg' => 'jpg', 'image/png' => 'png', 'video/mp4' => 'mp4']);
        $query->execute([$reportId, $file['original_name'], $file['stored_name'],
            $file['mime_type'], $file['size_bytes']]);
    }
}

function remove_report_files(int $reportId): void
{
    global $filesToRemove;
    $ids = $_POST['remove_attachments'] ?? [];
    if (!is_array($ids) || count($ids) > 5) {
        throw new ApiError('Invalid attachment selection.');
    }
    foreach (array_unique(array_map('positive_id', $ids)) as $id) {
        $query = db()->prepare('SELECT stored_name FROM report_attachments WHERE id=? AND report_id=?');
        $query->execute([$id, $reportId]);
        $file = $query->fetch();
        if (!$file) {
            throw new ApiError('Attachment not found.', 404);
        }
        $query = db()->prepare('DELETE FROM report_attachments WHERE id=? AND report_id=?');
        $query->execute([$id, $reportId]);
        $filesToRemove[] = upload_directory() . '/' . $file['stored_name'];
    }
}

function delete_files(array $paths): void
{
    foreach ($paths as $path) {
        if (is_file($path) && !unlink($path)) {
            error_log('ResiCare could not remove a stored file.');
        }
    }
}

function send_file(string $path, string $mime, string $name): never
{
    if (!is_file($path)) {
        throw new ApiError('The attachment file is unavailable.', 404);
    }
    header('Content-Type: ' . $mime);
    header('Content-Disposition: inline; filename="attachment"; filename*=UTF-8\'\'' . rawurlencode($name));
    header('Content-Length: ' . filesize($path));
    header("Content-Security-Policy: sandbox");
    session_write_close();
    readfile($path);
    exit;
}

try {
    $postLimit = ini_bytes(ini_get('post_max_size'));
    if ($postLimit > 0 && (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $postLimit) {
        throw new ApiError('The combined upload exceeds PHP post_max_size. Select fewer or smaller files.', 413);
    }
    $action = field($_GET + $_POST, 'action', 40);
    $readActions = ['bootstrap', 'reports', 'report-get', 'notifications', 'attachment',
        'legacy-attachment', 'profile-picture', 'admin-reports'];
    $isRead = in_array($action, $readActions, true);
    if ($_SERVER['REQUEST_METHOD'] !== ($isRead ? 'GET' : 'POST')) {
        throw new ApiError('This HTTP method is not allowed.', 405);
    }
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    if (!$isRead && !hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) {
        throw new ApiError('Your session has changed. Refresh the page and try again.', 403);
    }

    switch ($action) {
        case 'bootstrap':
            $user = current_user(false);
            if ($user) {
                $query = db()->prepare('SELECT COUNT(*) FROM reports WHERE user_id=?');
                $query->execute([$user['id']]);
                $user['report_count'] = (int)$query->fetchColumn();
            }
            respond(['user' => $user, 'csrf' => $_SESSION['csrf'],
                'pending_otp' => !empty($_SESSION['pending_user_id']),
                'upload_limit' => upload_limit(),
                'total_upload_limit' => $postLimit,
                'max_files' => min(5, (int)ini_get('max_file_uploads'))]);

        case 'signup':
            $name = field($_POST, 'name', 120);
            $address = field($_POST, 'address', 255);
            $email = strtolower(field($_POST, 'email', 190));
            $username = field($_POST, 'username', 60);
            $password = $_POST['password'] ?? '';
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !preg_match('/^[a-zA-Z0-9_.-]{3,60}$/D', $username)) {
                throw new ApiError('Use a valid email and a username with 3–60 letters, numbers, dots, underscores or hyphens.');
            }
            if (!is_string($password) || strlen($password) < 8 || strlen($password) > 72) {
                throw new ApiError('Use a password containing 8–72 bytes.');
            }
            $query = db()->prepare('INSERT INTO users(name,address,email,username,password_hash) VALUES(?,?,?,?,?)');
            $query->execute([$name, $address, $email, $username, password_hash($password, PASSWORD_DEFAULT)]);
            session_regenerate_id(true);
            unset($_SESSION['user_id'], $_SESSION['pending_user_id']);
            respond(['message' => 'Account created. Please log in.']);

        case 'login':
            $username = field($_POST, 'username', 190);
            $password = $_POST['password'] ?? '';
            $query = db()->prepare('SELECT id,email,password_hash FROM users WHERE username=?');
            $query->execute([$username]);
            $user = $query->fetch();
            if (!$user || !is_string($password) || !password_verify($password, $user['password_hash'])) {
                throw new ApiError('Incorrect username or password.', 401);
            }
            issue_otp((int)$user['id'], $user['email']);
            session_regenerate_id(true);
            unset($_SESSION['user_id']);
            $_SESSION['pending_user_id'] = (int)$user['id'];
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
            respond(['message' => 'Verification code sent.', 'require_otp' => true, 'csrf' => $_SESSION['csrf']]);

        case 'verify-otp':
            $pendingId = (int)($_SESSION['pending_user_id'] ?? 0);
            if (!$pendingId) {
                throw new ApiError('Your login session expired. Please log in again.', 401);
            }
            $code = field($_POST, 'code', 6);
            if (!preg_match('/^\d{6}$/', $code)) {
                throw new ApiError('Enter the 6-digit code.');
            }
            $query = db()->prepare('SELECT id,code_hash FROM auth_otps WHERE user_id=? AND used_at IS NULL AND expires_at > NOW() ORDER BY id DESC LIMIT 1');
            $query->execute([$pendingId]);
            $otp = $query->fetch();
            if (!$otp || !password_verify($code, $otp['code_hash'])) {
                throw new ApiError('Invalid or expired code.', 401);
            }
            db()->prepare('UPDATE auth_otps SET used_at=NOW() WHERE id=?')->execute([$otp['id']]);
            session_regenerate_id(true);
            unset($_SESSION['pending_user_id']);
            $_SESSION['user_id'] = $pendingId;
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
            respond(['message' => 'Login successful.', 'csrf' => $_SESSION['csrf'], 'user' => current_user()]);

        case 'resend-otp':
            $pendingId = (int)($_SESSION['pending_user_id'] ?? 0);
            if (!$pendingId) {
                throw new ApiError('Your login session expired. Please log in again.', 401);
            }
            $query = db()->prepare('SELECT email FROM users WHERE id=?');
            $query->execute([$pendingId]);
            $email = $query->fetchColumn();
            if (!$email) {
                throw new ApiError('Account not found.', 404);
            }
            issue_otp($pendingId, $email);
            respond(['message' => 'A new verification code has been sent.']);

        case 'logout':
            $_SESSION = [];
            session_destroy();
            setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => '/',
                'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
                'httponly' => true, 'samesite' => 'Lax']);
            respond(['message' => 'Logged out.']);

        case 'profile':
            $user = current_user();
            $name = field($_POST, 'name', 120);
            $address = field($_POST, 'address', 255);
            $email = strtolower(field($_POST, 'email', 190));
            $username = field($_POST, 'username', 60);
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !preg_match('/^[a-zA-Z0-9_.-]{3,60}$/D', $username)) {
                throw new ApiError('Use a valid email and username.');
            }
            $query = db()->prepare('UPDATE users SET name=?,address=?,email=?,username=? WHERE id=?');
            $query->execute([$name, $address, $email, $username, $user['id']]);
            respond(['message' => 'Profile saved.']);

        case 'profile-photo':
            $user = current_user();
            $pdo = db();
            $pdo->beginTransaction();
            $query = $pdo->prepare('SELECT profile_picture FROM users WHERE id=? FOR UPDATE');
            $query->execute([$user['id']]);
            $oldPhoto = $query->fetchColumn();
            $file = save_file($_FILES['photo'] ?? [], [
                'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp']);
            $query = $pdo->prepare('UPDATE users SET profile_picture=? WHERE id=?');
            $query->execute([$file['stored_name'], $user['id']]);
            if ($oldPhoto) {
                $filesToRemove[] = upload_directory() . '/' . $oldPhoto;
            }
            $pdo->commit();
            $newFiles = [];
            delete_files($filesToRemove);
            respond(['message' => 'Profile picture saved.']);

        case 'profile-picture':
            $user = current_user();
            $query = db()->prepare('SELECT profile_picture FROM users WHERE id=?');
            $query->execute([$user['id']]);
            $name = $query->fetchColumn();
            if (!$name) {
                throw new ApiError('Profile picture not found.', 404);
            }
            $path = upload_directory() . '/' . $name;
            if (!is_file($path)) {
                throw new ApiError('Profile picture is unavailable.', 404);
            }
            send_file($path, (new finfo(FILEINFO_MIME_TYPE))->file($path), 'profile-picture');

        case 'change-password':
            $user = current_user();
            $oldPassword = $_POST['current_password'] ?? '';
            $newPassword = $_POST['new_password'] ?? '';
            $confirmation = $_POST['confirm_password'] ?? '';
            $pdo = db();
            $pdo->beginTransaction();
            $query = $pdo->prepare('SELECT password_hash FROM users WHERE id=? FOR UPDATE');
            $query->execute([$user['id']]);
            if (!is_string($oldPassword) || !password_verify($oldPassword, $query->fetchColumn())) {
                throw new ApiError('Current password is incorrect.');
            }
            if (!is_string($newPassword) || strlen($newPassword) < 8 || strlen($newPassword) > 72 || $newPassword !== $confirmation) {
                throw new ApiError('New passwords must match and contain at least 8 characters (maximum 72 bytes).');
            }
            $query = $pdo->prepare('UPDATE users SET password_hash=? WHERE id=?');
            $query->execute([password_hash($newPassword, PASSWORD_DEFAULT), $user['id']]);
            $pdo->commit();
            $newFiles = [];
            session_regenerate_id(true);
            respond(['message' => 'Password changed.']);

        case 'report-create':
            $user = current_user();
            [$title, $category, $location, $description] = report_values();
            $pdo = db();
            $pdo->beginTransaction();
            $query = $pdo->prepare('INSERT INTO reports(user_id,title,category,location,description) VALUES(?,?,?,?,?)');
            $query->execute([$user['id'], $title, $category, $location, $description]);
            $id = (int)$pdo->lastInsertId();
            save_report_files($id, 0);
            log_status($id, (int)$user['id'], null, 'Pending', 'Report submitted.');
            $report = owned_report($id, $user);
            $pdo->commit();
            $newFiles = [];
            respond(['message' => 'Report submitted.', 'report' => report_details($report)], 201);

        case 'reports':
            $user = current_user();
            $query = db()->prepare('SELECT * FROM reports WHERE user_id=? ORDER BY id DESC');
            $query->execute([$user['id']]);
            respond(['reports' => array_map('report_details', $query->fetchAll())]);

        case 'report-get':
            $user = current_user();
            $id = positive_id($_GET['id'] ?? null);
            respond(['report' => report_details(owned_report($id, $user))]);

        case 'report-update':
            $user = current_user();
            $id = positive_id($_POST['id'] ?? null);
            $version = positive_id($_POST['version'] ?? null);
            [$title, $category, $location, $description] = report_values();
            $pdo = db();
            $pdo->beginTransaction();
            $oldReport = owned_report($id, $user, true);
            if ((int)$oldReport['user_id'] !== (int)$user['id']) {
                throw new ApiError('Only the report owner can edit its details.', 403);
            }
            if ((int)$oldReport['version'] !== $version) {
                throw new ApiError('This report changed while you were editing. Reload it before saving.', 409);
            }
            remove_report_files($id);
            save_report_files($id, count(attachments($id)) + ($oldReport['attachment'] ? 1 : 0));
            $query = $pdo->prepare('UPDATE reports SET title=?,category=?,location=?,description=?,version=version+1 WHERE id=? AND user_id=?');
            $query->execute([$title, $category, $location, $description, $id, $user['id']]);
            $pdo->commit();
            $newFiles = [];
            delete_files($filesToRemove);
            respond(['message' => 'Report updated.']);

        case 'report-delete':
            $user = current_user();
            $id = positive_id($_POST['id'] ?? null);
            $pdo = db();
            $pdo->beginTransaction();
            $deletedReport = owned_report($id, $user, true);
            if ($deletedReport['attachment']) {
                $legacyName = basename($deletedReport['attachment']);
                if (preg_match('/^[a-f0-9]{32}\.(jpg|png|gif|webp|mp4|webm|pdf)$/D', $legacyName)) {
                    $filesToRemove[] = __DIR__ . '/uploads/' . $legacyName;
                }
            }
            $query = $pdo->prepare('SELECT stored_name FROM report_attachments WHERE report_id=?');
            $query->execute([$id]);
            foreach ($query->fetchAll() as $file) {
                $filesToRemove[] = upload_directory() . '/' . $file['stored_name'];
            }
            $query = $pdo->prepare('DELETE FROM reports WHERE id=?');
            $query->execute([$id]);
            $pdo->commit();
            $newFiles = [];
            delete_files($filesToRemove);
            respond(['message' => 'Report deleted.']);

        case 'attachment':
            $user = current_user();
            $query = db()->prepare('SELECT * FROM report_attachments WHERE id=?');
            $query->execute([positive_id($_GET['id'] ?? null)]);
            $file = $query->fetch();
            if (!$file) {
                throw new ApiError('Attachment not found.', 404);
            }
            owned_report((int)$file['report_id'], $user);
            send_file(upload_directory() . '/' . $file['stored_name'], $file['mime_type'], $file['original_name']);

        case 'legacy-attachment':
            $user = current_user();
            $report = owned_report(positive_id($_GET['id'] ?? null), $user);
            $name = basename((string)$report['attachment']);
            if (!preg_match('/^[a-f0-9]{32}\.(jpg|png|gif|webp|mp4|webm|pdf)$/D', $name)) {
                throw new ApiError('Legacy attachment is unavailable.', 404);
            }
            $path = __DIR__ . '/uploads/' . $name;
            if (!is_file($path)) {
                throw new ApiError('Copy the legacy upload into this project to view it.', 404);
            }
            send_file($path, (new finfo(FILEINFO_MIME_TYPE))->file($path), $name);

        case 'notifications':
            $user = current_user();
            $query = db()->prepare('SELECT s.id,s.report_id,s.previous_status,s.new_status,s.note,s.created_at,r.title,r.created_at AS report_created_at FROM report_status_updates s JOIN reports r ON r.id=s.report_id WHERE r.user_id=? ORDER BY s.id DESC');
            $query->execute([$user['id']]);
            respond(['updates' => $query->fetchAll()]);

        case 'admin-reports':
            admin_user();
            $query = db()->query('SELECT r.*,u.name AS owner_name,u.email AS owner_email FROM reports r JOIN users u ON u.id=r.user_id ORDER BY r.id DESC');
            respond(['reports' => array_map('report_details', $query->fetchAll())]);

        case 'admin-status':
            $admin = admin_user();
            $id = positive_id($_POST['id'] ?? null);
            $version = positive_id($_POST['version'] ?? null);
            $status = field($_POST, 'status', 30);
            $note = field($_POST, 'note', 1000, false);
            if (!in_array($status, ['Pending', 'In Progress', 'Resolved', 'Rejected'], true)) {
                throw new ApiError('Choose a valid status.');
            }
            $pdo = db();
            $pdo->beginTransaction();
            $report = owned_report($id, $admin, true);
            if ((int)$report['version'] !== $version) {
                throw new ApiError('This report was changed by another user. Reload before updating its status.', 409);
            }
            if ($status !== $report['status'] || $note !== '') {
                $query = $pdo->prepare('UPDATE reports SET status=?,version=version+1 WHERE id=?');
                $query->execute([$status, $id]);
                log_status($id, (int)$admin['id'], $report['status'], $status, $note);
            }
            $pdo->commit();
            $newFiles = [];
            respond(['message' => 'Status saved.']);

        case 'forgot':
            $email = strtolower(field($_POST, 'email', 190));
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                throw new ApiError('Enter a valid email.');
            }
            $pdo = db();
            $query = $pdo->prepare('SELECT id, email FROM users WHERE email = ? LIMIT 1');
            $query->execute([$email]);
            $user = $query->fetch();
            if ($user) {
                $token = bin2hex(random_bytes(32));
                $tokenHash = hash('sha256', $token);
                $pdo->prepare('DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL')->execute([$user['id']]);
                $pdo->prepare('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))')
                    ->execute([$user['id'], $tokenHash]);
                $resetUrl = 'http://localhost/ResiCare/reset-password.html?token=' . $token;
                error_log('ResiCare Password Reset for ' . $user['email'] . ': ' . $resetUrl);
            }
            respond(['message' => 'If that email exists, a reset link has been sent.']);

        case 'reset-password':
            $token = field($_POST, 'token', 200);
            $newPassword = $_POST['new_password'] ?? '';
            $confirmPassword = $_POST['confirm_password'] ?? '';
            if (!is_string($newPassword) || strlen($newPassword) < 8 || strlen($newPassword) > 72) {
                throw new ApiError('Password must be 8–72 characters.');
            }
            if ($newPassword !== $confirmPassword) {
                throw new ApiError('Passwords do not match.');
            }
            $pdo = db();
            $tokenHash = hash('sha256', $token);
            $query = $pdo->prepare('SELECT id, user_id FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() LIMIT 1');
            $query->execute([$tokenHash]);
            $reset = $query->fetch();
            if (!$reset) {
                throw new ApiError('Invalid or expired reset link.', 400);
            }
            $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($newPassword, PASSWORD_DEFAULT), $reset['user_id']]);
            $pdo->prepare('UPDATE password_resets SET used_at = NOW() WHERE id = ?')->execute([$reset['id']]);
            respond(['message' => 'Password updated. You can now log in.']);

        default:
            throw new ApiError('Unknown action.', 404);
    }
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    delete_files($newFiles);
    $status = 500;
    $message = 'Server error. Check PHP, the database connection and the imported schema.';
    if ($error instanceof ApiError) {
        $status = $error->status;
        $message = $error->getMessage();
    } elseif ($error instanceof PDOException && $error->getCode() === '23000') {
        $status = 409;
        $message = 'The email or username is already registered, or a related record has changed.';
    } else {
        error_log((string)$error);
    }
    http_response_code($status);
    echo json_encode(['ok' => false, 'message' => $message], JSON_INVALID_UTF8_SUBSTITUTE);
}
