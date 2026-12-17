<?php
session_start();
require_once __DIR__.'/config.php';
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
$action = $_POST['action'] ?? $_GET['action'] ?? '';
try {
 $pdo = db();
 switch ($action) {
 case 'signup':
   $name=clean($_POST['name']??''); $address=clean($_POST['address']??''); $email=strtolower(clean($_POST['email']??'')); $username=clean($_POST['username']??''); $password=$_POST['password']??'';
   if (!$name||!$address||!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($username)<3||strlen($password)<8) json_response(['ok'=>false,'message'=>'Complete all fields. Use a valid email, username (3+ characters) and password (8+ characters).'],422);
   $q=$pdo->prepare('INSERT INTO users(name,address,email,username,password_hash) VALUES(?,?,?,?,?)');
   try {$q->execute([$name,$address,$email,$username,password_hash($password,PASSWORD_DEFAULT)]);} catch(PDOException $e){ if($e->getCode()==='23000') json_response(['ok'=>false,'message'=>'Email or username is already registered.'],409); throw $e; }
   $_SESSION['user_id']=(int)$pdo->lastInsertId(); json_response(['ok'=>true,'message'=>'Account created successfully.']);
 case 'login':
   $q=$pdo->prepare('SELECT id,password_hash FROM users WHERE username=? OR email=?'); $u=clean($_POST['username']??''); $q->execute([$u,$u]); $user=$q->fetch();
   if(!$user||!password_verify($_POST['password']??'',$user['password_hash'])) json_response(['ok'=>false,'message'=>'Incorrect username/email or password.'],401);
   session_regenerate_id(true); $_SESSION['user_id']=(int)$user['id']; json_response(['ok'=>true,'message'=>'Login successful.']);
 case 'logout': session_unset(); session_destroy(); json_response(['ok'=>true]);
 case 'me': $id=require_login(); $q=$pdo->prepare('SELECT id,name,address,email,username FROM users WHERE id=?'); $q->execute([$id]); json_response(['ok'=>true,'user'=>$q->fetch()]);
 case 'profile':
   $id=require_login(); $name=clean($_POST['name']??''); $address=clean($_POST['address']??''); $email=strtolower(clean($_POST['email']??'')); $username=clean($_POST['username']??'');
   if(!$name||!$address||!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($username)<3) json_response(['ok'=>false,'message'=>'Please provide valid profile details.'],422);
   try {$q=$pdo->prepare('UPDATE users SET name=?,address=?,email=?,username=? WHERE id=?');$q->execute([$name,$address,$email,$username,$id]);}catch(PDOException $e){if($e->getCode()==='23000')json_response(['ok'=>false,'message'=>'Email or username is already in use.'],409);throw $e;}
   json_response(['ok'=>true,'message'=>'Profile updated.']);
 case 'change-password':
   $id=require_login(); $old=$_POST['current_password']??''; $new=$_POST['new_password']??'';
   $q=$pdo->prepare('SELECT password_hash FROM users WHERE id=?');$q->execute([$id]);$u=$q->fetch();
   if(!$u||!password_verify($old,$u['password_hash']))json_response(['ok'=>false,'message'=>'Current password is incorrect.'],422);
   if(strlen($new)<8||$new!==($_POST['confirm_password']??''))json_response(['ok'=>false,'message'=>'New passwords must match and contain at least 8 characters.'],422);
   $q=$pdo->prepare('UPDATE users SET password_hash=? WHERE id=?');$q->execute([password_hash($new,PASSWORD_DEFAULT),$id]);json_response(['ok'=>true,'message'=>'Password changed.']);
 case 'report-create':
   $id=require_login(); $title=clean($_POST['title']??''); $desc=clean($_POST['description']??''); if(!$title||!$desc)json_response(['ok'=>false,'message'=>'Title and description are required.'],422);
   $file=save_upload('media',['image/jpeg','image/png','image/gif','image/webp','video/mp4','video/webm'],15*1024*1024);
   $q=$pdo->prepare('INSERT INTO reports(user_id,title,description,attachment) VALUES(?,?,?,?)');$q->execute([$id,$title,$desc,$file]);json_response(['ok'=>true,'message'=>'Report submitted.']);
 case 'reports':
   $id=require_login();$q=$pdo->prepare('SELECT id,title,description,attachment,status,DATE_FORMAT(created_at,"%Y-%m-%d") AS date FROM reports WHERE user_id=? ORDER BY created_at DESC');$q->execute([$id]);json_response(['ok'=>true,'reports'=>$q->fetchAll()]);
 case 'report-get':
   $id=require_login();$rid=(int)($_GET['id']??0);if(!$rid)json_response(['ok'=>false,'message'=>'Invalid report ID.'],422);
   $q=$pdo->prepare('SELECT id,title,description,attachment,status FROM reports WHERE id=? AND user_id=?');$q->execute([$rid,$id]);$report=$q->fetch();if(!$report)json_response(['ok'=>false,'message'=>'Report not found.'],404);json_response(['ok'=>true,'report'=>$report]);
 case 'report-update':
   $id=require_login();$rid=(int)($_POST['id']??0);$title=clean($_POST['title']??'');$desc=clean($_POST['description']??'');if(!$rid||!$title||!$desc)json_response(['ok'=>false,'message'=>'Valid report details are required.'],422);
   $q=$pdo->prepare('UPDATE reports SET title=?,description=? WHERE id=? AND user_id=?');$q->execute([$title,$desc,$rid,$id]);if(!$q->rowCount())json_response(['ok'=>false,'message'=>'Report not found or unchanged.'],404);json_response(['ok'=>true,'message'=>'Report updated.']);
 case 'report-delete':
   $id=require_login();$q=$pdo->prepare('DELETE FROM reports WHERE id=? AND user_id=?');$q->execute([(int)($_POST['id']??0),$id]);if(!$q->rowCount())json_response(['ok'=>false,'message'=>'Report not found.'],404);json_response(['ok'=>true,'message'=>'Report deleted.']);
 case 'financial':
   $id=require_login();$name=clean($_POST['fullname']??'');$income=$_POST['income']??'';$reason=clean($_POST['reason']??'');if(!$name||!is_numeric($income)||$income<0||!$reason)json_response(['ok'=>false,'message'=>'Enter valid application details.'],422);
   $file=save_upload('doc',['application/pdf','image/jpeg','image/png'],5*1024*1024);$q=$pdo->prepare('INSERT INTO financial_applications(user_id,fullname,income,reason,document) VALUES(?,?,?,?,?)');$q->execute([$id,$name,$income,$reason,$file]);json_response(['ok'=>true,'message'=>'Financial support application submitted.']);
 case 'forgot': json_response(['ok'=>true,'message'=>'If this email is registered, password reset instructions will be sent. Email delivery must be configured on the server.']);
 default: json_response(['ok'=>false,'message'=>'Unknown action.'],404);
 }
} catch (Throwable $e) { error_log($e); json_response(['ok'=>false,'message'=>'Server error. Check PHP/MySQL configuration.'],500); }
function save_upload(string $field,array $types,int $max): ?string {
 if(empty($_FILES[$field])||$_FILES[$field]['error']===UPLOAD_ERR_NO_FILE)return null;
 $f=$_FILES[$field]; if($f['error']!==UPLOAD_ERR_OK||$f['size']>$max)json_response(['ok'=>false,'message'=>'Upload failed or file is too large.'],422);
 $mime=(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);if(!in_array($mime,$types,true))json_response(['ok'=>false,'message'=>'File type is not allowed.'],422);
 $dir=__DIR__.'/uploads';if(!is_dir($dir))mkdir($dir,0750,true);$ext=['image/jpeg'=>'jpg','image/png'=>'png','image/gif'=>'gif','image/webp'=>'webp','video/mp4'=>'mp4','video/webm'=>'webm','application/pdf'=>'pdf'][$mime];$name=bin2hex(random_bytes(16)).'.'.$ext;
 if(!move_uploaded_file($f['tmp_name'],$dir.'/'.$name))json_response(['ok'=>false,'message'=>'Could not save uploaded file.'],500);return 'backend/uploads/'.$name;
}
