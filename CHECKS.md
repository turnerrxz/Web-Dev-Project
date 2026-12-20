# Development verification record

## Environment

PHP 8.2.36 WebAssembly was used to execute the PHP application. A temporary test copy used SQLite instead of MySQL because a MySQL server is unavailable in this execution environment. The test copy omitted MySQL FOR UPDATE clauses. The delivered application uses PDO MySQL and keeps those row locks.

The HTML and JavaScript were exercised in headless Chromium. The original css/style.css and assets folder were absent from the uploaded source, so full visual and media checks remain for the original frontend installation.

JavaScript syntax was checked with Node. Both PHP files passed PHP 8.2 syntax checks.

## PHP API checks

- Passed — Unauthenticated report access is rejected.
- Passed — Mutation without CSRF token is rejected.
- Passed — Signup, duplicate validation and password login.
- Passed — Report creation with uploaded PNG and database reference.
- Passed — Read, update, delete and attachment access isolated between users.
- Passed — Owner can retrieve original uploaded bytes.
- Passed — Regular user cannot list all reports or change statuses.
- Passed — Saving unchanged report succeeds.
- Passed — Malformed attachment selections are rejected without PHP warnings.
- Passed — Stale edit is rejected.
- Passed — Edit persists data, replaces attachment and removes original file.
- Passed — Disallowed file rolls back report creation.
- Passed — Profile, picture, password verification and logout persist.
- Passed — Admin changes status and only the owner sees its update.
- Passed — Deletion removes report, attachment access and dependent status history.
- Passed — Unconfigured email recovery reports its limitation.

## Frontend interaction checks

- Passed — Real login routes administrator to management page.
- Passed — Report form submits selected PNG and displays server reference.
- Passed — Saved report renders text safely and unchanged edit succeeds.
- Passed — Admin status save produces owner notification.
- Passed — Profile data persists across reload.
- Passed — Delete button removes the stored report.
- Passed — Regular account is denied the admin interface on mobile viewport.
- Passed — No JavaScript page exceptions in exercised flows.

## Complete on XAMPP

- Import backend/schema.sql into the existing community_portal database and verify users and reports remain.
- Re-import the SQL once to confirm that the upgrade can be rerun.
- Check the new users.role, reports.category, reports.location and reports.version fields.
- Confirm the two new related tables report_attachments and report_status_updates.
- Repeat signup/login and report CRUD against MySQL.
- Open a new upload link as its owner, another user and the administrator.
- Check status updates in Notifications after refreshing.
- Check the original desktop/mobile styling, image assets and videos.
- Configure the PHP upload limits if larger files are required.

## Owner-confirmed XAMPP walkthrough

The owner subsequently tested registration, report creation with category and location, reading and refreshing, editing, deletion, uploaded-image access, administrator status changes, owner notifications and direct denial of admin.html to a regular user on MariaDB in XAMPP.

A fresh MySQL/MariaDB installation and large-file limits should be verified on the receiving computer.

