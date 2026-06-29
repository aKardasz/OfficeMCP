import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { RequestHandlerExtra } from "@modelcontextprotocol/sdk/shared/protocol.js";
import type { ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";
import type { ServerNotification, ServerRequest } from "@modelcontextprotocol/sdk/types.js";

import { GraphClient } from "./graph.js";
import { getAuthDiagnostics } from "./auth.js";
import { config } from "./config.js";

type ToolResult = {
  content: Array<{ type: "text"; text: string }>;
};

type HandlerExtra = RequestHandlerExtra<ServerRequest, ServerNotification>;
type ToolConfig = {
  title?: string;
  description?: string;
  inputSchema?: unknown;
  outputSchema?: unknown;
  annotations?: ToolAnnotations;
  _meta?: Record<string, unknown>;
};

function textResult(value: unknown): ToolResult {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(value, null, 2)
      }
    ]
  };
}

async function withGraph<T>(accessToken: string | undefined, work: (client: GraphClient) => Promise<T>): Promise<T> {
  if (!accessToken) {
    throw new Error("No Microsoft Graph access token available for this request.");
  }

  return work(new GraphClient(accessToken));
}

function graphTokenFromExtra(
  extra: HandlerExtra,
  getGraphTokenForSession: (sessionId?: string) => string | undefined
): string | undefined {
  return getGraphTokenForSession(extra.sessionId) ?? extra.authInfo?.token;
}

function readOnlyTool<T extends ToolConfig>(config: T): T {
  return {
    ...config,
    annotations: {
      readOnlyHint: true,
      openWorldHint: true,
      ...config.annotations
    }
  } as T;
}

function mutatingTool<T extends ToolConfig>(config: T): T {
  return {
    ...config,
    annotations: {
      readOnlyHint: false,
      openWorldHint: true,
      ...config.annotations
    }
  } as T;
}

export function registerOfficeTools(
  server: McpServer,
  getGraphTokenForSession: (sessionId?: string) => string | undefined
): void {
  server.registerTool(
    "server_get_status",
    readOnlyTool({
      title: "Server Status",
      description: "Get MCP server runtime and configuration status that does not require Microsoft Graph access.",
      inputSchema: {}
    }),
    async (_args: Record<string, never>) => {
      return textResult({
        serverName: "office-mcp-server",
        version: "0.1.0",
        authEnabled: config.AUTH_ENABLED,
        graphTokenMode: config.GRAPH_TOKEN_MODE,
        publicBaseUrl: config.publicBaseUrl.href,
        maxFileSizeBytes: config.MAX_FILE_SIZE_BYTES
      });
    }
  );

  server.registerTool(
    "server_get_auth_diagnostics",
    readOnlyTool({
      title: "Auth Diagnostics",
      description: "Get non-secret authentication diagnostics and warnings for operator troubleshooting.",
      inputSchema: {}
    }),
    async (_args: Record<string, never>) => {
      return textResult(getAuthDiagnostics());
    }
  );

  server.registerTool(
    "user_get_profile",
    readOnlyTool({
      title: "User Profile",
      description: "Get the current Microsoft 365 user profile and manager context.",
      inputSchema: {}
    }),
    async (_args: Record<string, never>, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, async (client) => {
        const me = await client.get("/me?$select=id,displayName,mail,userPrincipalName,jobTitle,officeLocation");
        let manager: unknown = null;
        try {
          manager = await client.get("/me/manager?$select=id,displayName,mail");
        } catch {
          manager = null;
        }

        return { me, manager };
      });

      return textResult(result);
    }
  );

  server.registerTool(
    "user_get_direct_reports",
    readOnlyTool({
      title: "Direct Reports",
      description: "List direct reports for the current user.",
      inputSchema: {}
    }),
    async (_args: Record<string, never>, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.get("/me/directReports?$select=id,displayName,mail,userPrincipalName,jobTitle")
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "user_get_org_context",
    readOnlyTool({
      title: "Organization Context",
      description: "Get organization and people context for the current user.",
      inputSchema: {}
    }),
    async (_args: Record<string, never>, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, async (client) => {
        const [organization, people] = await Promise.all([
          client.get("/organization?$select=id,displayName,verifiedDomains"),
          client.get("/me/people?$top=10&$select=displayName,scoredEmailAddresses,jobTitle")
        ]);

        return { organization, people };
      });
      return textResult(result);
    }
  );

  server.registerTool(
    "mail_list_messages",
    readOnlyTool({
      title: "Mail List",
      description: "List recent messages from the signed-in user's mailbox.",
      inputSchema: {
        top: z.number().int().min(1).max(50).default(10)
      }
    }),
    async ({ top }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.get(
          `/me/messages?$top=${top}&$select=id,subject,from,receivedDateTime,bodyPreview,isRead,hasAttachments&$orderby=receivedDateTime DESC`
        )
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "mail_get_message",
    readOnlyTool({
      title: "Mail Message",
      description: "Get a specific message by id.",
      inputSchema: {
        messageId: z.string().min(1)
      }
    }),
    async ({ messageId }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.get(`/me/messages/${messageId}?$select=id,subject,from,toRecipients,ccRecipients,receivedDateTime,body,bodyPreview,isRead`)
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "mail_search_messages",
    readOnlyTool({
      title: "Mail Search",
      description: "Search mail for the signed-in user.",
      inputSchema: {
        query: z.string().min(1),
        top: z.number().int().min(1).max(25).default(10)
      }
    }),
    async ({ query, top }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.post("/search/query", {
          requests: [
            {
              entityTypes: ["message"],
              query: {
                queryString: query
              },
              size: top
            }
          ]
        })
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "mail_send_message",
    mutatingTool({
      title: "Mail Send",
      description: "Send a message as the current user.",
      inputSchema: {
        to: z.array(z.string().email()).min(1),
        subject: z.string().min(1),
        body: z.string().min(1),
        contentType: z.enum(["Text", "HTML"]).default("Text")
      }
    }),
    async ({ to, subject, body, contentType }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      await withGraph(graphToken, (client) =>
        client.postNoContent("/me/sendMail", {
          message: {
            subject,
            body: {
              contentType,
              content: body
            },
            toRecipients: to.map((address) => ({
              emailAddress: { address }
            }))
          },
          saveToSentItems: true
        })
      );
      return textResult({ sent: true, recipientCount: to.length, subject });
    }
  );

  server.registerTool(
    "mail_create_draft",
    mutatingTool({
      title: "Mail Draft",
      description: "Create a draft message for the current user.",
      inputSchema: {
        to: z.array(z.string().email()).default([]),
        subject: z.string().min(1),
        body: z.string().min(1),
        contentType: z.enum(["Text", "HTML"]).default("Text")
      }
    }),
    async ({ to, subject, body, contentType }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.post("/me/messages", {
          subject,
          body: {
            contentType,
            content: body
          },
          toRecipients: to.map((address) => ({
            emailAddress: { address }
          }))
        })
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "mail_reply_to_message",
    mutatingTool({
      title: "Mail Reply",
      description: "Reply to a specific message.",
      inputSchema: {
        messageId: z.string().min(1),
        comment: z.string().default("")
      }
    }),
    async ({ messageId, comment }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      await withGraph(graphToken, (client) =>
        client.postNoContent(`/me/messages/${messageId}/reply`, {
          comment
        })
      );
      return textResult({ replied: true, messageId });
    }
  );

  server.registerTool(
    "calendar_list_events",
    readOnlyTool({
      title: "Calendar Events",
      description: "List upcoming events for the signed-in user.",
      inputSchema: {
        startDateTime: z.string().datetime().optional(),
        endDateTime: z.string().datetime().optional(),
        top: z.number().int().min(1).max(50).default(10)
      }
    }),
    async ({ startDateTime, endDateTime, top }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const start = startDateTime ?? new Date().toISOString();
      const end = endDateTime ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const result = await withGraph(graphToken, (client) =>
        client.get(
          `/me/calendarView?startDateTime=${encodeURIComponent(start)}&endDateTime=${encodeURIComponent(end)}&$top=${top}`
        )
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "calendar_get_event",
    readOnlyTool({
      title: "Calendar Event",
      description: "Get a specific event by id.",
      inputSchema: {
        eventId: z.string().min(1)
      }
    }),
    async ({ eventId }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.get(`/me/events/${eventId}`));
      return textResult(result);
    }
  );

  server.registerTool(
    "calendar_create_event",
    mutatingTool({
      title: "Calendar Create Event",
      description: "Create a calendar event for the signed-in user.",
      inputSchema: {
        subject: z.string().min(1),
        startDateTime: z.string().datetime(),
        endDateTime: z.string().datetime(),
        timeZone: z.string().default("UTC"),
        attendees: z.array(z.string().email()).default([])
      }
    }),
    async ({ subject, startDateTime, endDateTime, timeZone, attendees }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.post("/me/events", {
          subject,
          start: { dateTime: startDateTime, timeZone },
          end: { dateTime: endDateTime, timeZone },
          attendees: attendees.map((email) => ({
            emailAddress: { address: email },
            type: "required"
          }))
        })
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "calendar_update_event",
    mutatingTool({
      title: "Calendar Update Event",
      description: "Update an existing event.",
      inputSchema: {
        eventId: z.string().min(1),
        subject: z.string().optional(),
        body: z.string().optional()
      }
    }),
    async ({ eventId, subject, body }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const payload: Record<string, unknown> = {};
      if (subject) payload.subject = subject;
      if (body) payload.body = { contentType: "Text", content: body };
      const result = await withGraph(graphToken, (client) => client.patch(`/me/events/${eventId}`, payload));
      return textResult(result);
    }
  );

  server.registerTool(
    "calendar_delete_event",
    mutatingTool({
      title: "Calendar Delete Event",
      description: "Delete an existing event.",
      inputSchema: {
        eventId: z.string().min(1)
      }
    }),
    async ({ eventId }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      await withGraph(graphToken, (client) => client.delete(`/me/events/${eventId}`));
      return textResult({ deleted: true, eventId });
    }
  );

  server.registerTool(
    "calendar_get_schedule",
    readOnlyTool({
      title: "Calendar Schedule",
      description: "Get availability for the current user and a set of attendees.",
      inputSchema: {
        schedules: z.array(z.string().email()).min(1),
        startDateTime: z.string().datetime(),
        endDateTime: z.string().datetime(),
        timeZone: z.string().default("UTC"),
        availabilityViewInterval: z.number().int().min(5).max(1440).default(30)
      }
    }),
    async ({ schedules, startDateTime, endDateTime, timeZone, availabilityViewInterval }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.post("/me/calendar/getSchedule", {
          schedules,
          startTime: { dateTime: startDateTime, timeZone },
          endTime: { dateTime: endDateTime, timeZone },
          availabilityViewInterval
        })
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "onedrive_search_files",
    readOnlyTool({
      title: "OneDrive Search",
      description: "Search OneDrive files for the current user.",
      inputSchema: {
        query: z.string().min(1)
      }
    }),
    async ({ query }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.get(`/me/drive/root/search(q='${encodeURIComponent(query)}')?$select=id,name,size,webUrl,file,parentReference`)
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "onedrive_list_children",
    readOnlyTool({
      title: "OneDrive Folder Children",
      description: "List children for a drive folder item.",
      inputSchema: {
        itemId: z.string().min(1)
      }
    }),
    async ({ itemId }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.get(`/me/drive/items/${itemId}/children?$select=id,name,size,webUrl,file,folder`)
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "onedrive_list_recent",
    readOnlyTool({
      title: "OneDrive Recent",
      description: "List recently used drive items for the current user.",
      inputSchema: {}
    }),
    async (_args: Record<string, never>, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.get("/me/drive/recent"));
      return textResult(result);
    }
  );

  server.registerTool(
    "onedrive_get_item",
    readOnlyTool({
      title: "OneDrive Item",
      description: "Get metadata for a OneDrive item by id.",
      inputSchema: {
        itemId: z.string().min(1)
      }
    }),
    async ({ itemId }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.get(
          `/me/drive/items/${itemId}?$select=id,name,size,webUrl,createdDateTime,lastModifiedDateTime,parentReference,file,folder`
        )
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "onedrive_create_folder",
    mutatingTool({
      title: "OneDrive Create Folder",
      description: "Create a folder under a parent drive item.",
      inputSchema: {
        parentItemId: z.string().min(1),
        name: z.string().min(1)
      }
    }),
    async ({ parentItemId, name }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.post(`/me/drive/items/${parentItemId}/children`, {
          name,
          folder: {},
          "@microsoft.graph.conflictBehavior": "rename"
        })
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "sharepoint_search_sites",
    readOnlyTool({
      title: "SharePoint Search",
      description: "Search SharePoint sites by keyword.",
      inputSchema: {
        query: z.string().min(1)
      }
    }),
    async ({ query }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.get(`/sites?search=${encodeURIComponent(query)}`));
      return textResult(result);
    }
  );

  server.registerTool(
    "sharepoint_get_site",
    readOnlyTool({
      title: "SharePoint Site",
      description: "Get metadata for a SharePoint site.",
      inputSchema: {
        siteId: z.string().min(1)
      }
    }),
    async ({ siteId }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.get(`/sites/${siteId}`));
      return textResult(result);
    }
  );

  server.registerTool(
    "sharepoint_list_site_drives",
    readOnlyTool({
      title: "SharePoint Site Drives",
      description: "List document libraries for a SharePoint site.",
      inputSchema: {
        siteId: z.string().min(1)
      }
    }),
    async ({ siteId }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.get(`/sites/${siteId}/drives`));
      return textResult(result);
    }
  );

  server.registerTool(
    "sharepoint_list_lists",
    readOnlyTool({
      title: "SharePoint Lists",
      description: "List lists for a SharePoint site.",
      inputSchema: {
        siteId: z.string().min(1)
      }
    }),
    async ({ siteId }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.get(`/sites/${siteId}/lists`));
      return textResult(result);
    }
  );

  server.registerTool(
    "sharepoint_list_items",
    readOnlyTool({
      title: "SharePoint List Items",
      description: "List items from a SharePoint list.",
      inputSchema: {
        siteId: z.string().min(1),
        listId: z.string().min(1)
      }
    }),
    async ({ siteId, listId }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.get(`/sites/${siteId}/lists/${listId}/items?expand=fields`));
      return textResult(result);
    }
  );

  server.registerTool(
    "teams_list_joined",
    readOnlyTool({
      title: "Teams List",
      description: "List Microsoft Teams the current user has joined.",
      inputSchema: {}
    }),
    async (_args: Record<string, never>, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.get("/me/joinedTeams"));
      return textResult(result);
    }
  );

  server.registerTool(
    "teams_list_chats",
    readOnlyTool({
      title: "Teams Chats",
      description: "List chats for the current user.",
      inputSchema: {}
    }),
    async (_args: Record<string, never>, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.get("/me/chats"));
      return textResult(result);
    }
  );

  server.registerTool(
    "teams_list_channels",
    readOnlyTool({
      title: "Team Channels",
      description: "List channels for a Microsoft Team.",
      inputSchema: {
        teamId: z.string().min(1)
      }
    }),
    async ({ teamId }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.get(`/teams/${teamId}/channels`));
      return textResult(result);
    }
  );

  server.registerTool(
    "teams_list_channel_messages",
    readOnlyTool({
      title: "Team Channel Messages",
      description: "List recent messages from a Microsoft Teams channel.",
      inputSchema: {
        teamId: z.string().min(1),
        channelId: z.string().min(1),
        top: z.number().int().min(1).max(50).default(20)
      }
    }),
    async ({ teamId, channelId, top }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.get(`/teams/${teamId}/channels/${channelId}/messages?$top=${top}`)
      );
      return textResult(result);
    }
  );

  server.registerTool(
    "teams_list_chat_messages",
    readOnlyTool({
      title: "Chat Messages",
      description: "List messages from a chat.",
      inputSchema: {
        chatId: z.string().min(1),
        top: z.number().int().min(1).max(50).default(20)
      }
    }),
    async ({ chatId, top }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.get(`/chats/${chatId}/messages?$top=${top}`));
      return textResult(result);
    }
  );

  server.registerTool(
    "word_extract_document_text",
    readOnlyTool({
      title: "Word Document Text",
      description: "Download a Word document from OneDrive or SharePoint and extract text, up to the configured size limit.",
      inputSchema: {
        driveId: z.string().min(1),
        itemId: z.string().min(1)
      }
    }),
    async ({ driveId, itemId }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) => client.extractWordText(driveId, itemId));
      return textResult(result);
    }
  );

  server.registerTool(
    "copilot_search_m365",
    readOnlyTool({
      title: "M365 Retrieval Search",
      description: "Run a cross-Microsoft 365 search across messages, events, chats, drive items, and sites.",
      inputSchema: {
        query: z.string().min(1),
        entityTypes: z
          .array(z.enum(["message", "event", "chatMessage", "driveItem", "site"]))
          .default(["message", "event", "chatMessage", "driveItem", "site"]),
        from: z.number().int().min(0).default(0),
        size: z.number().int().min(1).max(25).default(10)
      }
    }),
    async ({ query, entityTypes, from, size }, extra) => {
      const graphToken = graphTokenFromExtra(extra, getGraphTokenForSession);
      const result = await withGraph(graphToken, (client) =>
        client.post("/search/query", {
          requests: [
            {
              entityTypes,
              query: {
                queryString: query
              },
              from,
              size
            }
          ]
        })
      );
      return textResult(result);
    }
  );
}
