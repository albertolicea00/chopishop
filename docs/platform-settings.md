# Platform settings and developer administrators

The control app has two separate audiences:

- `admin`: Chopi shop operations and moderation at `/admin`.
- `platform_admin`: internal developer administrators at `/platform/config`.

## Access provisioning

Only a trusted Supabase database administrator or the service role can change a profile's `role`. To grant an existing account platform access, run this query in the Supabase SQL Editor after replacing the email with the exact account to authorize:

```sql
update public.profiles profile
set role = 'platform_admin'
from auth.users account
where account.id = profile.id
  and lower(account.email) = lower('EXACT_EXISTING_LOGIN_EMAIL')
returning profile.id, profile.username, profile.role;
```

The query should return exactly one existing account. Do not grant `platform_admin` through a browser client, app form, or seller/moderator action. To remove access, change that trusted account's role to `admin` or `user` through the SQL Editor.

## Settings and enforcement

`platform_settings` stores only configuration that has a defined validation and server-side consumer. `platform_settings_audit` records old and new values, reason, actor, and time. Browser roles have no direct table access; only `platform_admin` can use the guarded read/update RPCs.

The initial `listing_limits` setting supports:

- `max_creates_per_day`: number of listing creations per seller in the Cuba calendar day; `null` means no limit.
- `max_active_listings`: number of active listings a seller can keep; `null` means no limit.

Both values default to `null` to preserve current behavior. The database serializes concurrent creates per seller, records creates even if a listing is later deleted, and checks active limits when a listing is created or reactivated. Seeded listings do not count toward seller quotas.

Settings are validated by `update_platform_setting`; arbitrary JSON keys, negative limits, decimals, and values above 10,000 are rejected. Add a database validator and enforcement path before adding a new setting key. Never store secrets in this table.

## Rollback

Set both listing limits to blank in the control panel to disable quota enforcement while keeping audit history. The additive migration is safe to leave in place with those defaults; rolling back application code will not affect existing seller behavior. Removing the schema later requires demoting all platform admins first and should be a separate reviewed migration because it would delete the audit trail.
