import { createClientFromRequest } from 'npm:@base44/sdk@0.8.46';

const EXPORTABLE_ENTITIES = [
  'Goal', 'GoalReminder', 'MoodEntry', 'ThoughtJournal', 'JournalTemplate',
  'JournalReminder', 'Conversation', 'CoachingSession', 'HealthMetric',
  'UserStreak', 'Badge', 'SavedResource', 'ProactiveReminder', 'AppNotification',
  'UserDeletedConversations', 'ForumPost', 'ForumComment', 'CommunityGroup',
  'GroupMembership', 'SharedProgress', 'UserPoints', 'Subscription',
  'VideoProgress', 'PlaylistVideo', 'Playlist', 'UserJourneyProgress',
  'ExerciseRecommendationFeedback', 'SessionSummary', 'CompanionMemory',
  'TherapyFeedback', 'CrisisAlert', 'CaseFormulation', 'MindGameActivity',
  'DailyFlow', 'DailyChallenge', 'ConsentRecord', 'StarterPath',
  'CommunityReaction', 'UserExerciseProgress'
];

const PAGE_SIZE = 500;
const MAX_PAGES = 100;

// Service-role operations must enforce the same owner as entity rules.
// Service-created records belong to their recipient, not their author.
function recordScope(name, email, memberId, subjectId = null) {
  if (subjectId) return { query: { subject_user_id: subjectId }, owns: row => row.subject_user_id === subjectId };
  if (!memberId) throw new Error('Missing actor');
  if (name === 'CrisisAlert') return {
    // Older rows predate server attribution. Prefer immutable creator IDs,
    // falling back to the previous email scope only if both IDs are absent.
    query: { $or: [
      { subject_user_id: memberId },
      { subject_user_id: null, created_by_id: memberId },
      { subject_user_id: null, created_by_id: null, created_by: email },
    ] },
    owns: row => row.subject_user_id != null ? row.subject_user_id === memberId
      : row.created_by_id != null ? row.created_by_id === memberId : row.created_by === email,
  };
  if (name === 'Subscription') return {
    query: { owner_user_id: memberId }, owns: row => row.owner_user_id === memberId,
  };
  if (name === 'AppNotification') return {
    query: { $or: [
      { recipient_user_id: memberId, server_delivered: true },
      { created_by_id: memberId, server_delivered: { $ne: true } },
    ] },
    owns: row => row.server_delivered === true
      ? row.recipient_user_id === memberId : row.created_by_id === memberId,
  };
  if (['Goal', 'MoodEntry', 'ThoughtJournal', 'UserExerciseProgress', 'MindGameActivity',
    'UserStreak', 'UserPoints', 'Badge', 'DailyFlow'].includes(name)) {
    return { query: { created_by_id: memberId }, owns: row => row.created_by_id === memberId };
  }
  return { query: { created_by: email }, owns: row => row.created_by === email };
}

async function readAllOwnedRecords(base44, entityName, email, memberId, subjectUserId = null) {
  const scope = recordScope(entityName, email, memberId, subjectUserId);
  const entityApi = base44.asServiceRole.entities[entityName];
  const records = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const batch = await entityApi.filter(
      scope.query,
      'created_date',
      PAGE_SIZE,
      page * PAGE_SIZE
    );
    // Service-role filters are not a substitute for checking every returned row.
    // Reject the entire entity export on a malformed or foreign batch.
    if (!Array.isArray(batch) || batch.some(record =>
      !record?.id || !scope.owns(record)
    )) throw new Error('Export ownership mismatch');
    records.push(...batch);
    if (batch.length < PAGE_SIZE) return { records, truncated: false };
  }

  return { records, truncated: true };
}

function sanitizeMessage(message) {
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    created_date: message.created_date,
    updated_date: message.updated_date,
    file_urls: message.file_urls || []
  };
}

function sanitizeConversation(conversation) {
  return {
    id: conversation.id,
    agent_name: conversation.agent_name,
    created_date: conversation.created_date,
    updated_date: conversation.updated_date,
    metadata: {
      name: conversation.metadata?.name,
      description: conversation.metadata?.description,
      type: conversation.metadata?.type,
      intent: conversation.metadata?.intent,
      session_id: conversation.metadata?.session_id
    },
    messages: Array.isArray(conversation.messages)
      ? conversation.messages.map(sanitizeMessage)
      : []
  };
}

Deno.serve(async (req) => {
  const reply = (data, status = 200) => Response.json(data, {
    status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Authorization' }
  });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user?.id || typeof user.email !== 'string' || !user.email.trim()) {
      return reply({ error: 'Unauthorized' }, 401);
    }

    const entities = {};
    const warnings = [];
    const truncatedEntities = [];

    for (const entityName of EXPORTABLE_ENTITIES) {
      try {
        const result = await readAllOwnedRecords(base44, entityName, user.email, user.id);
        entities[entityName] = entityName === 'CrisisAlert' ? result.records.map(record => ({
          id: record.id, surface: record.surface, reason_code: record.reason_code,
          conversation_id: record.conversation_id, session_id: record.session_id, created_date: record.created_date,
        })) : result.records;
        if (result.truncated) truncatedEntities.push(entityName);
      } catch {
        entities[entityName] = [];
        warnings.push(`${entityName}: export unavailable`);
      }
    }

    try {
      const result = await readAllOwnedRecords(base44, 'AccountAccess', user.email, user.id, user.id);
      entities.AccountAccess = result.records.map(record => ({
        adult_status: record.adult_status, policy_version: record.policy_version,
        attested_at: record.attested_at, attestation_language: record.attestation_language,
        forms_review_allowed: record.forms_review_allowed, forms_updated_at: record.forms_updated_at,
      }));
      if (result.truncated) truncatedEntities.push('AccountAccess');
    } catch {
      entities.AccountAccess = [];
      warnings.push('AccountAccess: export unavailable');
    }

    try {
      const result = await readAllOwnedRecords(base44, 'FileDeletionRequest', user.email, user.id, user.id);
      entities.FileDeletionRequest = result.records.map(record => ({
        status: record.status, requested_at: record.requested_at, submitted_at: record.submitted_at,
        confirmed_at: record.confirmed_at, cleared_at: record.cleared_at,
        coverage: record.coverage, file_count: record.file_uris?.length || 0,
      }));
      if (result.truncated) truncatedEntities.push('FileDeletionRequest');
    } catch {
      entities.FileDeletionRequest = [];
      warnings.push('FileDeletionRequest: export unavailable');
    }

    try {
      const result = await readAllOwnedRecords(base44, 'AIContentReport', user.email, user.id, user.id);
      entities.AIContentReport = result.records.map(record => ({
        id: record.id, conversation_id: record.conversation_id, message_id: record.message_id,
        reason: record.reason, details: record.details, response_text: record.response_text,
        status: record.status, reported_at: record.reported_at,
      }));
      if (result.truncated) truncatedEntities.push('AIContentReport');
    } catch {
      entities.AIContentReport = [];
      warnings.push('AIContentReport: export unavailable');
    }

    let agentConversations = [];
    try {
      const conversations = await base44.agents.getConversations();
      agentConversations = conversations.map(sanitizeConversation);
    } catch {
      warnings.push('Agent conversations: export unavailable');
    }

    return reply({
      schema_version: '1.0',
      exported_at: new Date().toISOString(),
      account: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        created_date: user.created_date,
        language: user.preferences?.language,
        preferences: user.preferences || {}
      },
      data: {
        entities,
        agent_conversations: agentConversations
      },
      integrity: {
        complete: warnings.length === 0 && truncatedEntities.length === 0,
        warnings,
        truncated_entities: truncatedEntities,
        omitted_fields: [
          'AI internal reasoning',
          'tool calls',
          'service credentials',
          'security-only platform metadata'
        ]
      }
    });
  } catch {
    return reply({ error: 'Data export could not be completed. Contact support or retry.' }, 500);
  }
});
