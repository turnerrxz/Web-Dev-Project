# Database design

The database name is community_portal. The original project uses users.id and reports.id as primary keys. The update keeps those names so existing records continue to work.

~~~mermaid
erDiagram
    USERS ||--o{ REPORTS : submits
    REPORTS ||--o{ REPORT_ATTACHMENTS : contains
    REPORTS ||--o{ REPORT_STATUS_UPDATES : records
    USERS o|--o{ REPORT_STATUS_UPDATES : changes
~~~

## users

| Field | SQL type | Purpose |
|---|---|---|
| id | INT, primary key, auto increment | Account identifier |
| name | VARCHAR(120) | Full name |
| address | VARCHAR(255) | Residential address |
| email | VARCHAR(190), unique | Email |
| username | VARCHAR(60), unique | Login name |
| password_hash | VARCHAR(255) | PHP-generated password hash |
| role | ENUM(user, admin) | Account permissions, default user |
| profile_picture | VARCHAR(100), nullable | Private stored image filename |
| created_at | TIMESTAMP | Account creation time |

## reports

| Field | SQL type | Purpose |
|---|---|---|
| id | INT, primary key, auto increment | Report identifier |
| user_id | INT, foreign key to users.id | Report owner |
| title | VARCHAR(180) | Subject |
| category | ENUM | Maintenance, Safety, Health, Community or Other |
| location | VARCHAR(255) | Block, unit or area |
| description | TEXT | Issue details |
| attachment | VARCHAR(255), nullable | Preserved legacy attachment path |
| status | ENUM | Pending, In Progress, Resolved or Rejected |
| version | INT | Detect a report changed after it was opened |
| created_at | TIMESTAMP | Submission time |
| updated_at | TIMESTAMP | Last modification time |

The displayed reference is derived from creation year and report ID, such as RPT-2026-000004.

## report_attachments

| Field | SQL type | Purpose |
|---|---|---|
| id | INT, primary key, auto increment | Attachment identifier |
| report_id | INT, foreign key to reports.id | Parent report |
| original_name | VARCHAR(255) | Filename shown to the user |
| stored_name | VARCHAR(100), unique | Random private filename |
| mime_type | VARCHAR(80) | Server-detected file type |
| size_bytes | BIGINT UNSIGNED | File size |
| created_at | TIMESTAMP | Upload time |

A report can contain up to five attachments. Their records are removed with the report and PHP removes their stored files after the database transaction commits.

## report_status_updates

| Field | SQL type | Purpose |
|---|---|---|
| id | INT, primary key, auto increment | Update identifier |
| report_id | INT, foreign key to reports.id | Parent report |
| changed_by | INT, nullable foreign key to users.id | Account responsible for the update |
| previous_status | VARCHAR(30), nullable | Earlier status |
| new_status | VARCHAR(30) | Saved status |
| note | VARCHAR(1000) | Optional update message |
| created_at | TIMESTAMP | Update time |

Submitting a new report records its initial Pending state. Administrative changes and notes appear in the owner's Notifications page. The report update and status history are saved in one transaction.

The original financial_applications table, when present, is retained by the upgrade. The supplied current Financial Support page contains external links, so it is outside this report workflow.

