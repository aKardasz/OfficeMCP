# Permissions Matrix

This matrix maps the current MCP tools to likely least-privilege delegated Microsoft Graph scopes. Final consent strategy still depends on the tenant and exact scenarios enabled.

| Tool family | Graph areas | Likely delegated scopes |
| --- | --- | --- |
| `user_*` | `/me`, `/me/manager`, `/me/people`, `/organization` | `User.Read`, `People.Read`, `OrgContact.Read.All` or `Organization.Read.All` depending on tenant behavior |
| `mail_list_messages`, `mail_search_messages` | messages and search | `Mail.ReadBasic` or `Mail.Read` |
| `mail_send_message` | send mail | `Mail.Send` |
| `calendar_list_events` | events | `Calendars.Read` |
| `calendar_create_event` | event creation | `Calendars.ReadWrite` |
| `calendar_get_schedule` | schedule lookup | `Calendars.ReadBasic` or `Calendars.Read` |
| `onedrive_*` | drive items, recent, search | `Files.Read` |
| `sharepoint_*` | sites and document libraries | `Sites.Read.All` |
| `teams_*` | teams, channels, channel messages | `Team.ReadBasic.All`, `Channel.ReadBasic.All`, `ChannelMessage.Read.All` |
| `word_extract_document_text` | drive item content | `Files.Read` or `Sites.Read.All` depending on source |
| `copilot_search_m365` | Graph search | depends on selected entity types; typically a combination of mail, calendar, files, sites, and Teams scopes |

## Guidance

- Start with read-only scopes for discovery scenarios.
- Add write scopes only for tools that actually mutate state.
- For production, prefer a dedicated MCP resource audience and OBO flow.
- Validate tenant admin consent needs before enabling Teams and organization-wide SharePoint scenarios.
