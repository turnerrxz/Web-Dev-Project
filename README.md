# ResiCare

Residential community portal with PHP/MySQL accounts, report CRUD, attachments, administrator review and status notifications.

## Run in XAMPP

1. Download the database-crud branch as a ZIP or clone it.
2. Name the application folder ResiCare_Separated_Files and place it at C:/xampp/htdocs/ResiCare_Separated_Files.
3. Start Apache and MySQL.
4. Open http://localhost/phpmyadmin and import backend/schema.sql. It creates community_portal when needed and upgrades existing core tables.
5. Open http://localhost/ResiCare_Separated_Files/signup.html and create a local account.
6. Log in at http://localhost/ResiCare_Separated_Files/login.html. Press Ctrl+F5 after updating files.

Connection settings are in backend/config.php. The standard XAMPP defaults are root with an empty password on 127.0.0.1.

## Set up an administrator

After registering an account, select community_portal in phpMyAdmin and run this query using the username you registered.

```sql
UPDATE users SET role = 'admin' WHERE username = 'your_username';
```

Log out using Profile and log in again. The administrator opens admin.html and sees the Admin navigation link. Ordinary new registrations receive the user role.

## Features

- Account registration, password login, profiles, profile images and password changes.
- Report creation, owner-specific reading, editing and deletion.
- Categories, locations, persistent report references and up to five attachments.
- Administrator review, status changes and update notes.
- Owner-specific status history in Notifications.
- Server-side role and ownership checks, prepared statements, CSRF tokens and file-type validation.
- Version checks to detect records changed after an edit form was opened.

Financial Support provides external programme links. The schema upgrade preserves a financial_applications table when one exists from the older project.

Optional email OTP and email password recovery require an email service. Password login is connected to the database.

## Upload storage and deployment

With standard XAMPP, new uploads are stored at C:/xampp/resicare_private_uploads, outside htdocs. PHP creates this folder on the first upload and checks permissions before serving files. Transfer this folder with a database export when moving a working installation.

For older imported report records, place their original files in backend/uploads. The API checks access before returning those files.

GitHub Pages serves the frontend. Use XAMPP or a PHP/MySQL host for database-backed operations.

For larger files, set upload_max_filesize to 50M, post_max_size to 256M and max_file_uploads to 20 in php.ini, then restart Apache. The form displays the effective server limits.

## Database and verification

DATABASE_DESIGN.md contains the field dictionary and ERD. CHECKS.md describes development checks and owner-confirmed local XAMPP tests.

The owner tested report CRUD, attachment access, status changes, notifications and restricted administrator access on MariaDB in XAMPP. Earlier automated PHP/frontend tests used a temporary SQLite adapter. A fresh MariaDB database restore remains to be checked on the receiving computer.

Old_Website contains the archived earlier website.

