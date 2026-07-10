# Integrations

## 1. Overview

This document specifies integration requirements for:

1. **Excel sync** — import, export, and cloud two-way sync
2. **Email notifications** — pipeline reports and daily summary
3. **WhatsApp notifications** — daily pipeline summary (text)
4. **Scheduled jobs** — cron-based daily summary generation

### Plan Assumptions

| Area | Assumption |
|------|------------|
| **Excel** | Cloud two-way sync via Microsoft Graph (OneDrive/SharePoint) as primary; CSV/XLSX import-export as fallback |
| **Email** | Transactional provider (SendGrid, Resend, or similar) |
| **WhatsApp** | Twilio WhatsApp Business API or Meta Cloud API — requires business verification; document constraint for proactive messages |
| **Users** | Single-user initially; notification settings stored per deployment |

### Implementation Status (MVP)

| Integration | MVP Status | Notes |
|-------------|------------|-------|
| Multi-sheet XLSX Import | ✅ Shipped | `POST /api/excel/import` — Deals, Line Items, Customers, Suppliers, Supplier Pipeline, Backlog, Deliveries, Products |
| Multi-sheet XLSX Export | ✅ Shipped | `GET /api/excel/export` — all entity sheets |
| On-demand email report | ✅ Shipped | `POST /api/reports/email` via Resend |
| Email settings UI | ✅ Shipped | `/settings`, `PATCH /api/settings/notifications` |
| LAN / mobile local access | ✅ Shipped | `npm run dev` binds `0.0.0.0`; responsive mobile drawer nav |
| Cloud Excel sync | Planned v1.1 | OneDrive/SharePoint via Microsoft Graph |
| Scheduled daily email | Planned v1.1 | Cron at `notification_settings.summary_time` |
| WhatsApp summary | Planned v1.2 | Twilio or Meta Cloud API |

---

## 2. Excel Integration

### 2.1 Integration Modes

| Mode | Phase | Description |
|------|-------|-------------|
| XLSX Import | MVP | Upload workbook; import all entity sheets |
| XLSX Export | MVP | Generate multi-sheet file from current data |
| Cloud Sync | v1.1 | Two-way sync with OneDrive/SharePoint or Google Sheets |

### 2.2 XLSX Import (MVP)

#### Flow

```mermaid
sequenceDiagram
    participant User
    participant App
    participant Parser
    participant DB

    User->>App: Upload XLSX file
    App->>Parser: Parse workbook
    Parser->>App: Return rows + headers
    App->>User: Show column mapping UI
    User->>App: Confirm mapping
    App->>DB: Upsert deals by excel_row_id
    App->>User: Show import summary
```

#### Implementation

**Library:** `xlsx` (SheetJS) or `exceljs`

**Steps:**
1. Accept file upload (max 10MB, .xlsx/.xls/.csv)
2. Parse first worksheet (or let user select)
3. Detect header row (first row with text values)
4. Show column mapping UI with auto-detected defaults
5. For each data row:
   - Map columns to deal fields per mapping
   - Transform values (trim, parse dates, map progress labels)
   - Upsert by `excel_row_id` (row number or hash of key fields)
6. Log sync in `sync_logs`
7. Return summary: created, updated, skipped, errors

**Error handling:**
- Invalid rows logged with row number and error message
- Partial import allowed (import valid rows, report errors)
- Duplicate detection by company_name + inquiry (warn, don't block)

#### API Endpoint

```
POST /api/excel/import
Content-Type: multipart/form-data

Body:
  file: <binary>
  worksheet?: string (default: first sheet)
  mapping?: JSON (optional, uses defaults if omitted)

Response:
{
  "status": "success" | "partial" | "failed",
  "created": 10,
  "updated": 5,
  "skipped": 2,
  "errors": [
    { "row": 15, "message": "Invalid email format" }
  ],
  "sync_log_id": "uuid"
}
```

### 2.3 XLSX Export (MVP)

#### Flow

1. User clicks "Export to Excel" in Settings or Deals page
2. App queries all deals (respecting current filters if export from filtered view)
3. Generate XLSX with sheets: Deals, Line Items, Suppliers
4. Return file download

#### Implementation

**Library:** `exceljs`

**Deals sheet columns:** Company Name, PIC, Contact Tel, Contact Email, Location, Inquiry, Brand, Progress, Status, Deal Total, Delivery Start, Delivery End, Won Date, Notes

**Line Items sheet columns:** Deal ID, Company Name, Brand, Item Name, Qty, Unit Price, Amount, Total Amount

**Suppliers sheet columns:** Deal ID, Company Name, Supplier Name, Item, Status, PO Number, Expected Delivery, Actual Delivery

#### API Endpoint

```
GET /api/excel/export
Query params:
  format: xlsx (default)
  include_line_items: boolean (default: true)
  include_suppliers: boolean (default: true)
  filters?: JSON (optional, same as deals list filters)

Response:
  Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
  Content-Disposition: attachment; filename="deals-export-2026-07-10.xlsx"
```

### 2.4 Cloud Excel Sync (v1.1)

#### Supported Providers

| Provider | API | Auth |
|----------|-----|------|
| Microsoft OneDrive/SharePoint | Microsoft Graph API | OAuth 2.0 |
| Google Sheets | Google Sheets API v4 | OAuth 2.0 |

**Recommendation:** Microsoft Graph for OneDrive/SharePoint Excel files (most common enterprise scenario).

#### Microsoft Graph Integration

**Required scopes:**
- `Files.ReadWrite` — read/write workbook
- `offline_access` — refresh token

**OAuth flow:**
1. User clicks "Connect Excel" in Settings
2. Redirect to Microsoft login with scopes
3. Callback receives authorization code
4. Exchange for access + refresh tokens
5. Store encrypted tokens in `excel_connections`
6. User provides workbook URL (OneDrive/SharePoint link)

**Workbook URL parsing:**
```
https://onedrive.live.com/edit?id=XXXXX
https://company.sharepoint.com/:x:/r/sites/.../file.xlsx
```
Extract drive item ID or path for API calls.

#### Sync Algorithm

```mermaid
flowchart TD
    A[Start Sync] --> B[Fetch Excel rows via Graph API]
    B --> C[Fetch app deals with excel_row_id]
    C --> D{Compare timestamps}
    D -->|Excel newer| E[Import changes to app]
    D -->|App newer| F[Export changes to Excel]
    D -->|Both changed| G[Conflict resolution modal]
    D -->|Same| H[Skip row]
    E --> I[Update sync_log]
    F --> I
    G --> I
    H --> I
    I --> J[End Sync]
```

**Pseudocode:**

```python
def sync_excel():
    excel_rows = fetch_excel_range(workbook_id, worksheet, "A:Z")
    app_deals = db.query(Deals).filter(excel_row_id.isnot(None))
    
    conflicts = []
    
    for row in excel_rows:
        app_deal = find_by_excel_row_id(row.id)
        
        if not app_deal:
            # New row in Excel → create in app
            create_deal_from_row(row)
        elif row.updated_at > app_deal.updated_at:
            if app_deal.updated_at > last_sync_at:
                # Conflict: both changed since last sync
                conflicts.append((row, app_deal))
            else:
                # Excel is newer → import
                update_deal_from_row(app_deal, row)
        elif app_deal.updated_at > last_sync_at:
            # App is newer → export
            update_excel_row(workbook_id, row.id, app_deal)
    
    # App deals not in Excel → export as new rows
    for app_deal in app_deals_not_in_excel:
        append_excel_row(workbook_id, app_deal)
    
    if conflicts:
        return {"status": "conflicts", "conflicts": conflicts}
    
    update_last_sync_at()
    return {"status": "success"}
```

#### Graph API Calls

**Read range:**
```
GET /me/drive/items/{item-id}/workbook/worksheets/{sheet}/range(address='A1:Z1000')
```

**Update cell:**
```
PATCH /me/drive/items/{item-id}/workbook/worksheets/{sheet}/range(address='A5')
Body: { "values": [["New Value"]] }
```

**Append row:**
```
POST /me/drive/items/{item-id}/workbook/worksheets/{sheet}/range(address='A1').insert(direction='Down')
```

#### Conflict Resolution UI

When conflicts detected:
1. Show modal with list of conflicting deals
2. For each conflict, show side-by-side diff (Excel value vs App value) per field
3. User selects "Use Excel" or "Use App" per field or per deal
4. Apply resolutions and complete sync

#### Sync Triggers

| Trigger | Description |
|---------|-------------|
| Manual | User clicks "Sync Now" in Settings |
| Scheduled | Cron every 15 minutes (configurable) |
| On save | Optional: sync single row after deal edit |

#### Rate Limits

- Microsoft Graph: 10,000 requests per 10 minutes per app
- Batch updates where possible
- Sync log tracks API call count

#### API Endpoints

```
POST /api/excel/connect
Body: { "provider": "microsoft", "workbook_url": "..." }
→ Redirects to OAuth

GET /api/excel/callback
Query: code, state
→ Stores tokens, redirects to Settings

POST /api/excel/sync
→ Triggers sync, returns status

GET /api/excel/sync-status
→ Returns last sync time, status, pending conflicts

POST /api/excel/resolve-conflicts
Body: { "resolutions": [{ "deal_id": "...", "fields": { "company_name": "app" } }] }
→ Applies resolutions and completes sync
```

### 2.5 Environment Variables (Excel)

```env
# Microsoft Graph
MICROSOFT_CLIENT_ID=your-client-id
MICROSOFT_CLIENT_SECRET=your-client-secret
MICROSOFT_REDIRECT_URI=https://yourapp.com/api/excel/callback

# Google Sheets (alternative)
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=https://yourapp.com/api/excel/callback

# Encryption for stored tokens
TOKEN_ENCRYPTION_KEY=32-byte-hex-key
```

---

## 3. Email Notifications

### 3.1 Provider Options

| Provider | Pros | Cons |
|----------|------|------|
| **Resend** | Simple API, good DX | Newer service |
| **SendGrid** | Mature, high volume | More complex setup |
| **Amazon SES** | Cheap at scale | AWS dependency |
| **Postmark** | Great deliverability | Transactional only |

**Recommendation:** Resend for simplicity, SendGrid for enterprise.

### 3.1 On-Demand Pipeline Report (MVP — Implemented)

Users can send a pipeline report immediately from the Dashboard (**Email Report** button) or Settings (**Send Report Now**).

**API:**

```
GET  /api/reports/email   → JSON { html, generatedAt } for preview
POST /api/reports/email   → Sends HTML report to configured recipients
GET  /api/settings/notifications
PATCH /api/settings/notifications
```

**Report contents:** KPI summary, pipeline funnel, customer master data (orders received), supplier master data (orders given), link to dashboard.

**Environment:**

```env
RESEND_API_KEY=re_xxxx
EMAIL_FROM=summary@yourdomain.com
```

Delivery is logged in `notification_logs`.

### 3.2 Daily Summary Email (v1.1 — Planned)

#### Schedule

- Cron job at user-configured time (default 08:00)
- Timezone-aware using `notification_settings.timezone`

#### Email Structure

**Subject:** `📊 Daily Pipeline Summary — {date}`

**HTML template sections:**

1. **Header:** App name, date, link to dashboard
2. **Pipeline snapshot:** Table of progress stage → count → total value
3. **Upcoming deliveries:** Table of deals due within alert window (overdue highlighted red)
4. **Backlog highlights:** Items with follow-up today or overdue
5. **Supplier attention:** Items stuck > threshold days
6. **Follow-up reminders:** Deals with next_action_date = today
7. **Footer:** Unsubscribe link (single user: link to Settings), app URL

#### Template Variables

```typescript
interface DailySummaryData {
  date: string;
  pipeline: { stage: string; count: number; value: number }[];
  openDealsTotal: { count: number; value: number };
  wonThisMonth: { count: number; value: number };
  upcomingDeliveries: {
    company: string;
    brand: string;
    deliveryEnd: string;
    daysRemaining: number;
    isOverdue: boolean;
  }[];
  backlogItems: {
    company: string;
    reason: string;
    priority: string;
    followUpDate: string;
    isOverdue: boolean;
  }[];
  stuckSuppliers: {
    supplier: string;
    item: string;
    status: string;
    daysInStatus: number;
    dealCompany: string;
  }[];
  followUpReminders: {
    company: string;
    action: string;
  }[];
  appUrl: string;
}
```

#### Implementation

**Library:** React Email (for template) + Resend/SendGrid SDK

**Cron job (pseudocode):**

```typescript
async function sendDailySummary() {
  const settings = await getNotificationSettings();
  
  if (!settings.email_enabled) return;
  
  const data = await gatherSummaryData(settings);
  const html = renderEmailTemplate(data, settings.summary_depth);
  
  await emailProvider.send({
    to: settings.email_recipients.split(','),
    subject: `📊 Daily Pipeline Summary — ${data.date}`,
    html,
  });
  
  await logNotification('email', 'success');
}
```

#### API Endpoints

```
POST /api/notifications/test
Body: { "channel": "email" }
→ Sends test email to configured recipients

GET /api/notifications/preview
→ Returns rendered HTML of current summary (for preview in Settings)
```

### 3.3 Environment Variables (Email)

```env
# Resend
RESEND_API_KEY=re_xxxx
EMAIL_FROM=summary@yourapp.com

# Or SendGrid
SENDGRID_API_KEY=SG.xxxx
EMAIL_FROM=summary@yourapp.com
```

---

## 4. WhatsApp Notifications

### 4.1 Provider Options

| Provider | Pros | Cons |
|----------|------|------|
| **Twilio** | Easy setup, sandbox for testing | Per-message cost |
| **Meta Cloud API** | Direct, no middleman | Business verification required |
| **MessageBird** | Alternative to Twilio | Less documentation |

**Recommendation:** Twilio for faster setup; Meta Cloud API for production scale.

### 4.2 Prerequisites

1. **Twilio:**
   - Twilio account with WhatsApp enabled
   - Sandbox for testing (join via code)
   - Production: approved WhatsApp Business Profile

2. **Meta Cloud API:**
   - Facebook Business account
   - WhatsApp Business API access
   - Phone number registered
   - Message templates approved (required for proactive messages)

**Important:** WhatsApp requires pre-approved message templates for outbound messages initiated by the business. Daily summary must use an approved template.

### 4.3 Message Template (Meta)

Submit for approval:

```
Name: daily_pipeline_summary
Category: UTILITY
Language: en

Body:
📊 Daily Pipeline Summary — {{1}}

Pipeline: {{2}} open deals ({{3}})
Won this month: {{4}} ({{5}})

⚠️ Deliveries:
{{6}}

📋 Backlog: {{7}} items ({{8}} need follow-up)

🏭 Suppliers: {{9}} items need attention

→ Open app: {{10}}
```

Variables:
1. Date
2. Open deal count
3. Open deal total value
4. Won count
5. Won value
6. Delivery summary (formatted text)
7. Backlog count
8. Follow-up needed count
9. Stuck supplier count
10. App URL

### 4.4 Plain Text Format

For Twilio (no template required in sandbox):

```
📊 Daily Pipeline Summary — Jul 10, 2026

Pipeline: 47 open deals ($1.2M)
Won this month: 8 ($340K)

⚠️ Deliveries:
• Acme Corp — due Jul 8 (OVERDUE)
• Beta Inc — due Jul 12 (4 days)

📋 Backlog: 5 items (2 need follow-up)

🏭 Suppliers: 3 items need attention

→ https://yourapp.com
```

**Character limit:** Keep under 1,600 characters (WhatsApp limit).

### 4.5 Implementation

```typescript
async function sendWhatsAppSummary() {
  const settings = await getNotificationSettings();
  
  if (!settings.whatsapp_enabled || !settings.whatsapp_number) return;
  
  const data = await gatherSummaryData(settings);
  const message = formatWhatsAppMessage(data, settings.summary_depth);
  
  // Twilio
  await twilioClient.messages.create({
    from: 'whatsapp:+14155238886', // Twilio sandbox or your number
    to: `whatsapp:${settings.whatsapp_number}`,
    body: message,
  });
  
  // Or Meta Cloud API with template
  await metaClient.sendTemplate({
    to: settings.whatsapp_number,
    template: 'daily_pipeline_summary',
    variables: extractTemplateVariables(data),
  });
  
  await logNotification('whatsapp', 'success');
}
```

### 4.6 Environment Variables (WhatsApp)

```env
# Twilio
TWILIO_ACCOUNT_SID=ACxxxx
TWILIO_AUTH_TOKEN=xxxx
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886

# Or Meta Cloud API
META_WHATSAPP_TOKEN=xxxx
META_WHATSAPP_PHONE_ID=xxxx
```

---

## 5. Scheduled Jobs

### 5.1 Job Definition

| Job | Schedule | Description |
|-----|----------|-------------|
| `daily_summary` | User-configured time (default 08:00) | Send email + WhatsApp summary |
| `excel_sync` | Every 15 minutes (if cloud connected) | Two-way Excel sync |
| `delivery_alerts` | Daily at 07:00 | Optional: extra alert for overdue deliveries |

### 5.2 Implementation Options

| Option | Pros | Cons |
|--------|------|------|
| **node-cron** | Simple, in-process | Dies with app restart |
| **Bull/BullMQ** | Redis-backed, retries | Requires Redis |
| **Vercel Cron** | Serverless, managed | Platform lock-in |
| **GitHub Actions** | Free, external | Less precise timing |

**Recommendation:** 
- MVP: `node-cron` in API server
- Production: BullMQ with Redis, or Vercel Cron for serverless

### 5.3 Cron Setup (node-cron)

```typescript
import cron from 'node-cron';

// Run every minute, check if it's time to send
cron.schedule('* * * * *', async () => {
  const settings = await getNotificationSettings();
  const now = getCurrentTimeInTimezone(settings.timezone);
  
  if (now.hour === settings.summary_time.hour && 
      now.minute === settings.summary_time.minute) {
    await sendDailySummary();
  }
});

// Excel sync every 15 minutes
cron.schedule('*/15 * * * *', async () => {
  const connection = await getExcelConnection();
  if (connection) {
    await syncExcel();
  }
});
```

### 5.4 Idempotency

Prevent duplicate sends if job runs twice:

```typescript
async function sendDailySummary() {
  const today = formatDate(new Date(), 'YYYY-MM-DD');
  const existing = await db.query(
    'SELECT id FROM notification_logs WHERE type = $1 AND date = $2',
    ['daily_summary', today]
  );
  
  if (existing.length > 0) {
    console.log('Daily summary already sent today');
    return;
  }
  
  // ... send notifications ...
  
  await db.insert('notification_logs', {
    type: 'daily_summary',
    date: today,
    channels: ['email', 'whatsapp'],
    status: 'success',
  });
}
```

### 5.5 Failure Handling

- Retry failed sends up to 3 times with exponential backoff
- Log failures to `notification_logs` with error message
- Optional: send failure alert to admin email
- Don't block other channels if one fails (email fails, still try WhatsApp)

### 5.6 Notification Log Table

```sql
CREATE TABLE notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type VARCHAR(50) NOT NULL, -- daily_summary, delivery_alert, test
  date DATE NOT NULL,
  channel VARCHAR(20), -- email, whatsapp
  status VARCHAR(20) NOT NULL, -- success, failed
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 6. Summary Data Gathering

Shared function used by email and WhatsApp:

```typescript
async function gatherSummaryData(settings: NotificationSettings) {
  const alertWindow = 14; // days
  const stuckThreshold = settings.supplier_stuck_threshold_days;
  
  return {
    date: formatDate(new Date(), 'MMM D, YYYY'),
    
    pipeline: await db.query(`
      SELECT progress, COUNT(*) as count, COALESCE(SUM(deal_total), 0) as value
      FROM deals
      WHERE progress NOT IN ('delivered', 'lost') AND is_backlogged = FALSE
      GROUP BY progress
    `),
    
    openDealsTotal: await db.query(`
      SELECT COUNT(*) as count, COALESCE(SUM(deal_total), 0) as value
      FROM deals
      WHERE progress NOT IN ('delivered', 'lost') AND is_backlogged = FALSE
    `),
    
    wonThisMonth: await db.query(`
      SELECT COUNT(*) as count, COALESCE(SUM(deal_total), 0) as value
      FROM deals
      WHERE progress IN ('order_received', 'on_delivery', 'delivered')
        AND won_date >= DATE_TRUNC('month', CURRENT_DATE)
    `),
    
    upcomingDeliveries: await db.query(`
      SELECT company_name, brand, delivery_end,
             (delivery_end - CURRENT_DATE) as days_remaining
      FROM deals
      WHERE progress IN ('order_received', 'on_delivery')
        AND delivery_end <= CURRENT_DATE + INTERVAL '${alertWindow} days'
      ORDER BY delivery_end ASC
      LIMIT 10
    `),
    
    backlogItems: await db.query(`
      SELECT d.company_name, b.reason, b.priority, b.follow_up_date
      FROM backlog_items b
      JOIN deals d ON d.id = b.deal_id
      WHERE b.resolved_at IS NULL
      ORDER BY b.priority DESC, b.follow_up_date ASC
      LIMIT 5
    `),
    
    stuckSuppliers: await db.query(`
      SELECT supplier_name, item_description, status,
             (CURRENT_DATE - updated_at::date) as days_in_status,
             d.company_name as deal_company
      FROM supplier_pipeline_items s
      LEFT JOIN deals d ON d.id = s.deal_id
      WHERE status != 'delivered' AND updated_at < NOW() - INTERVAL '${stuckThreshold} days'
      LIMIT 5
    `),
    
    followUpReminders: await db.query(`
      SELECT company_name, next_action_note
      FROM deals
      WHERE next_action_date = CURRENT_DATE
        AND progress NOT IN ('delivered', 'lost')
    `),
    
    appUrl: process.env.APP_URL,
  };
}
```

---

## 7. Security Considerations

### 7.1 Token Storage

- Encrypt OAuth tokens at rest (AES-256)
- Store encryption key in environment variable, not in code
- Refresh tokens before expiry (proactive refresh at 80% of TTL)

### 7.2 API Keys

- All provider API keys in environment variables
- Never expose in client-side code
- Rotate keys periodically

### 7.3 Webhook Validation

If using webhooks (e.g., Twilio status callbacks):
- Validate webhook signatures
- Use HTTPS only

### 7.4 Rate Limiting

- Limit test notification sends to 5 per hour
- Limit manual sync to 1 per minute

---

## 8. Testing

### 8.1 Email Testing

- Use provider sandbox/test mode in development
- Mailhog or similar for local email capture
- "Send test" button in Settings sends immediately

### 8.2 WhatsApp Testing

- Twilio sandbox: join via code, send to sandbox number
- Meta: use test phone numbers in development

### 8.3 Excel Testing

- Mock Graph API responses in unit tests
- Test files in `fixtures/` directory
- Test conflict scenarios with pre-seeded data

### 8.4 Cron Testing

- Manual trigger endpoint: `POST /api/cron/trigger?job=daily_summary`
- Protected by admin auth or dev-only flag

---

## 9. Monitoring

### 9.1 Metrics to Track

- Sync success/failure rate
- Sync duration
- Notification delivery rate
- API call counts (Graph, Twilio, email provider)

### 9.2 Alerts

- Alert admin if sync fails 3 consecutive times
- Alert if daily summary not sent by expected time + 30 minutes

### 9.3 Logs

- Structured JSON logs for all integration events
- Include: timestamp, operation, status, duration, error (if any)
