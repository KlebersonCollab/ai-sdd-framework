<template>
  <section class="space-y-4">
    <!-- Top Bar: Live Sensor Health -->
    <div class="bg-surface-1 border border-hairline rounded-lg p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div class="space-y-1">
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-semantic-success"></span>
          <h2 class="text-sm font-semibold text-ink tracking-tight">Live Command Center</h2>
        </div>
        <p class="text-xs text-ink-subtle">
          Monitor hook activity in real time, verify SDD sensors, and dispatch commands or prompts to your active terminal session.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <!-- Integrity Sensor Pill -->
        <div
          class="flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-mono"
          :class="sensors.integrity.ok ? 'bg-surface-2 border-hairline text-ink-muted' : 'bg-surface-2 border-hairline-strong text-ink'"
        >
          <span
            class="w-2 h-2 rounded-full"
            :class="sensors.integrity.ok ? 'bg-semantic-success' : 'bg-primary'"
          ></span>
          <span>Integrity:</span>
          <span class="text-ink">{{ sensorsLoading ? 'checking...' : (sensors.integrity.ok ? 'OK' : 'FAIL') }}</span>
        </div>

        <!-- Drift Sensor Pill -->
        <div
          class="flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-mono"
          :class="sensors.drift.ok ? 'bg-surface-2 border-hairline text-ink-muted' : 'bg-surface-2 border-hairline-strong text-ink'"
        >
          <span
            class="w-2 h-2 rounded-full"
            :class="sensors.drift.ok ? 'bg-semantic-success' : 'bg-primary'"
          ></span>
          <span>Drift:</span>
          <span class="text-ink">{{ sensorsLoading ? 'checking...' : sensors.drift.summary }}</span>
        </div>

        <button
          type="button"
          @click="loadSensors"
          :disabled="sensorsLoading"
          class="px-3 py-1.5 rounded-md bg-surface-3 hover:bg-surface-4 border border-hairline text-xs font-mono text-ink-muted hover:text-ink transition-colors disabled:opacity-50"
        >
          {{ sensorsLoading ? 'Checking...' : 'Refresh Sensors' }}
        </button>
      </div>
    </div>

    <!-- Command Composer & Quick SDD Actions -->
    <div class="bg-surface-1 border border-hairline rounded-lg p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-[11px] font-mono uppercase tracking-wider text-ink-subtle">Quick SDD Actions</span>
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-for="action in quickActions"
            :key="action.label"
            type="button"
            @click="dispatchQuickAction(action)"
            class="px-2.5 py-1 rounded-md bg-surface-2 hover:bg-surface-3 border border-hairline hover:border-hairline-strong text-xs font-mono text-ink-muted hover:text-ink transition-colors"
            :title="action.command"
          >
            {{ action.label }}
          </button>
        </div>
      </div>

      <!-- Target Selector + AI CLI Launchers -->
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-2 pt-2 border-t border-hairline">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[11px] font-mono uppercase tracking-wider text-ink-subtle mr-1">Target:</span>
          <button
            v-for="opt in targetOptions"
            :key="opt.id"
            type="button"
            @click="selectTarget(opt.id)"
            class="px-2.5 py-1 rounded-md text-xs font-mono border transition-colors"
            :class="dispatchTarget === opt.id
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface-2 text-ink-muted border-hairline hover:text-ink hover:border-hairline-strong'"
          >
            {{ opt.label }}
          </button>
          <span
            v-if="dispatchTarget === 'antigravity'"
            class="px-2 py-0.5 rounded text-[10px] font-mono border"
            :class="antigravityAvailable ? 'bg-surface-2 border-hairline-strong text-semantic-success' : 'bg-surface-2 border-hairline text-ink-subtle'"
          >
            {{ antigravityAvailable ? 'API ready' : 'API env missing' }}
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[10px] font-mono uppercase tracking-wider text-ink-subtle mr-1">Launch in Drawer:</span>
          <button
            v-for="cli in aiCliLaunchers"
            :key="cli.cmd"
            type="button"
            @click="launchAiCli(cli)"
            class="px-2 py-1 rounded bg-surface-3 hover:bg-surface-4 border border-hairline text-[11px] font-mono text-primary-hover transition-colors"
            :title="`Start ${cli.cmd} inside TerminalDrawer`"
          >
            Start {{ cli.label }}
          </button>
        </div>
      </div>

      <form @submit.prevent="submitComposer(false)" class="flex flex-col sm:flex-row gap-2">
        <input
          v-model="composerText"
          type="text"
          :placeholder="composerPlaceholder"
          class="flex-1 bg-canvas border border-hairline focus:border-primary focus:outline-none rounded-md px-3 py-2 text-xs font-mono text-ink placeholder:text-ink-tertiary"
        />
        <label
          v-if="dispatchTarget !== 'antigravity'"
          class="flex items-center gap-1.5 px-2.5 py-2 rounded-md bg-surface-2 border border-hairline text-[11px] font-mono text-ink-muted select-none cursor-pointer"
        >
          <input v-model="appendEnter" type="checkbox" class="accent-primary" />
          <span>Enter</span>
        </label>
        <button
          type="submit"
          :disabled="!composerText.trim() || sending"
          class="px-4 py-2 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-xs font-mono font-medium transition-colors disabled:opacity-40"
        >
          {{ submitButtonLabel }}
        </button>
      </form>

      <!-- Inline Feedback / Guard Banner -->
      <div
        v-if="composerWarning"
        class="px-3 py-2 rounded-md bg-surface-2 border border-primary/50 text-xs font-mono text-ink-muted flex flex-wrap items-center justify-between gap-2"
      >
        <span>{{ composerWarning }}</span>
        <div v-if="showForceSendShell" class="flex items-center gap-2">
          <button
            type="button"
            @click="submitComposer(true)"
            class="px-2 py-0.5 rounded bg-surface-3 hover:bg-surface-4 border border-hairline-strong text-[11px] text-ink"
          >
            Run in Shell anyway
          </button>
          <button
            type="button"
            @click="composerWarning = ''; showForceSendShell = false"
            class="text-[11px] text-ink-subtle hover:text-ink"
          >
            Cancel
          </button>
        </div>
      </div>
      <div
        v-if="composerStatus"
        class="px-3 py-2 rounded-md bg-surface-2 border border-hairline text-xs font-mono text-semantic-success"
      >
        {{ composerStatus }}
      </div>
    </div>

    <!-- Real-Time Activity Timeline -->
    <div class="bg-surface-1 border border-hairline rounded-lg overflow-hidden">
      <div class="px-4 py-3 bg-surface-2 border-b border-hairline flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="text-xs font-mono font-semibold text-ink uppercase tracking-wider">Activity Timeline</span>
          <span class="px-1.5 py-0.5 rounded bg-surface-3 border border-hairline text-[10px] font-mono text-ink-muted">
            {{ filteredEvents.length }}
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button
            v-for="cat in filterCategories"
            :key="cat"
            type="button"
            @click="activeFilter = cat"
            class="px-2 py-0.5 rounded text-[11px] font-mono border transition-colors"
            :class="activeFilter === cat
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface-3 text-ink-muted border-hairline hover:text-ink'"
          >
            {{ cat }}
          </button>
          <button
            type="button"
            @click="loadActivity"
            class="ml-1 px-2 py-0.5 rounded bg-surface-3 hover:bg-surface-4 border border-hairline text-[11px] font-mono text-ink-muted hover:text-ink transition-colors"
          >
            Reload
          </button>
        </div>
      </div>

      <div v-if="filteredEvents.length === 0" class="px-4 py-10 text-center text-xs font-mono text-ink-subtle">
        No activity events recorded yet for filter "{{ activeFilter }}". Hook executions and terminal dispatches will appear here in real time.
      </div>

      <ul v-else class="divide-y divide-hairline max-h-[460px] overflow-y-auto">
        <li
          v-for="(item, idx) in filteredEvents"
          :key="`${item.timestamp}-${idx}`"
          class="px-4 py-2.5 flex items-start justify-between gap-3 hover:bg-surface-2/60 transition-colors"
        >
          <div class="flex items-start gap-3 min-w-0">
            <span
              class="mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono uppercase tracking-wide border shrink-0"
              :class="eventBadgeClass(item.event)"
            >
              {{ item.event }}
            </span>
            <div class="min-w-0">
              <p class="text-xs font-mono text-ink break-words">{{ item.summary }}</p>
              <p v-if="item.decision" class="text-[10px] font-mono text-ink-subtle mt-0.5">
                decision: {{ item.decision }}
              </p>
            </div>
          </div>
          <span class="text-[10px] font-mono text-ink-tertiary shrink-0 whitespace-nowrap">
            {{ formatTime(item.timestamp) }}
          </span>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';

const emit = defineEmits(['dispatch-command']);

const events = ref([]);
const activeFilter = ref('all');
const composerText = ref('');
const appendEnter = ref(true);
const sending = ref(false);
const sensorsLoading = ref(false);
const dispatchTarget = ref('shell'); // 'shell' | 'ai-cli' | 'antigravity'
const antigravityAvailable = ref(false);
const composerWarning = ref('');
const composerStatus = ref('');
const showForceSendShell = ref(false);

const targetOptions = [
  { id: 'shell', label: 'Shell (PowerShell)' },
  { id: 'ai-cli', label: 'AI CLI (Drawer)' },
  { id: 'antigravity', label: 'New Antigravity Chat' }
];

const aiCliLaunchers = [
  { label: 'agy', cmd: 'agy' },
  { label: 'claude', cmd: 'claude' },
  { label: 'codex', cmd: 'codex' }
];

const sensors = ref({
  timestamp: null,
  integrity: { ok: true, summary: 'pending' },
  drift: { ok: true, driftingFiles: [], summary: 'pending' }
});

const filterCategories = ['all', 'session', 'command', 'blocked', 'stop', 'sensor', 'prompt'];

const quickActions = [
  { label: 'Drift Check', command: 'node .agents/scripts/check-spec-drift.js --working-tree', event: 'sensor' },
  { label: 'Verify SDD', command: 'node .agents/scripts/verify-sdd-integrity.js', event: 'sensor' },
  { label: 'Spec Review', command: 'npm run spec-review', event: 'command' },
  { label: 'SDD Review', command: 'npm run review', event: 'command' },
  { label: 'npm test', command: 'npm test', event: 'command' }
];

const composerPlaceholder = computed(() => {
  if (dispatchTarget.value === 'antigravity') {
    return 'Write a prompt to start a new Antigravity conversation via local API...';
  }
  if (dispatchTarget.value === 'ai-cli') {
    return 'Write a prompt for the AI CLI running inside TerminalDrawer (start agy/claude/codex first)...';
  }
  return 'Type a shell command (e.g., npm test, git status, node .agents/scripts/verify-sdd-integrity.js)...';
});

const submitButtonLabel = computed(() => {
  if (dispatchTarget.value === 'antigravity') return 'Create Chat';
  if (dispatchTarget.value === 'ai-cli') return 'Send Prompt';
  return 'Run Command';
});

function selectTarget(id) {
  dispatchTarget.value = id;
  composerWarning.value = '';
  composerStatus.value = '';
  showForceSendShell.value = false;
}

function looksLikeProseForShell(text) {
  if (/[\r\n]/.test(text)) return true;
  if (text.includes('│') || text.includes('┃')) return true;
  const words = text.trim().split(/\s+/);
  const first = (words[0] || '').toLowerCase();
  const knownShellStarts = [
    'npm', 'npx', 'node', 'git', 'dir', 'ls', 'cd', 'pwd', 'cat', 'type', 'echo',
    'clear', 'cls', 'Get-', 'Set-', 'Select-', 'Test-', 'New-', 'Remove-', 'python',
    'pip', 'cargo', 'go', 'docker', 'curl', 'agy', 'claude', 'codex'
  ].map(s => s.toLowerCase());
  const looksLikeCmd = knownShellStarts.some(prefix => first === prefix || first.startsWith(prefix));
  return words.length >= 6 && !looksLikeCmd;
}

const filteredEvents = computed(() => {
  if (activeFilter.value === 'all') return events.value;
  return events.value.filter(e => e.event === activeFilter.value);
});

function eventBadgeClass(ev) {
  if (ev === 'blocked') return 'bg-surface-3 border-primary text-primary-hover';
  if (ev === 'session' || ev === 'sensor') return 'bg-surface-3 border-hairline-strong text-semantic-success';
  if (ev === 'prompt') return 'bg-primary/15 border-primary/40 text-primary-hover';
  return 'bg-surface-3 border-hairline text-ink-muted';
}

function formatTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch (e) {
    return String(iso);
  }
}

async function loadActivity() {
  try {
    const res = await fetch('/api/activity?limit=150');
    if (!res.ok) return;
    const data = await res.json();
    events.value = Array.isArray(data.events) ? data.events : [];
  } catch (err) {
    // Keep existing feed on transient network error
  }
}

async function loadSensors() {
  sensorsLoading.value = true;
  try {
    const res = await fetch('/api/sensors/status');
    if (!res.ok) return;
    const data = await res.json();
    sensors.value = {
      timestamp: data.timestamp || new Date().toISOString(),
      integrity: data.integrity || { ok: false, summary: 'unavailable' },
      drift: data.drift || { ok: false, driftingFiles: [], summary: 'unavailable' }
    };
  } catch (err) {
    sensors.value.integrity = { ok: false, summary: 'error' };
  } finally {
    sensorsLoading.value = false;
  }
}

async function recordDispatch(eventType, summaryText) {
  try {
    await fetch('/api/activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: eventType,
        decision: 'dispatched',
        summary: summaryText.slice(0, 500)
      })
    });
    await loadActivity();
  } catch (err) {
    // Non-fatal UI logging error
  }
}

async function loadAntigravityStatus() {
  try {
    const res = await fetch('/api/antigravity/status');
    if (!res.ok) return;
    const data = await res.json();
    antigravityAvailable.value = Boolean(data.available);
  } catch (err) {
    antigravityAvailable.value = false;
  }
}

async function launchAiCli(cli) {
  composerWarning.value = '';
  composerStatus.value = `Launching "${cli.cmd}" inside TerminalDrawer...`;
  dispatchTarget.value = 'ai-cli';
  emit('dispatch-command', cli.cmd + '\r');
  await recordDispatch('command', `Launch AI CLI: ${cli.cmd}`);
}

async function dispatchQuickAction(action) {
  composerWarning.value = '';
  showForceSendShell.value = false;
  emit('dispatch-command', action.command + '\r');
  await recordDispatch(action.event || 'command', action.command);
}

async function submitComposer(forceShell = false) {
  const text = composerText.value.trim();
  if (!text) return;

  composerWarning.value = '';
  composerStatus.value = '';
  showForceSendShell.value = false;

  if (dispatchTarget.value === 'shell' && !forceShell && looksLikeProseForShell(text)) {
    composerWarning.value = 'This looks like natural-language text or a table, not a PowerShell command. Start an AI CLI (e.g., agy) or switch Target to "New Antigravity Chat".';
    showForceSendShell.value = true;
    return;
  }

  sending.value = true;
  try {
    if (dispatchTarget.value === 'antigravity') {
      const res = await fetch('/api/antigravity/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text, title: text.slice(0, 60) })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        composerWarning.value = data.error || `Antigravity API error (HTTP ${res.status}).`;
        return;
      }
      composerStatus.value = 'Created new Antigravity conversation with your prompt.';
      composerText.value = '';
      await loadActivity();
      return;
    }

    emit('dispatch-command', appendEnter.value ? `${text}\r` : text);
    await recordDispatch(dispatchTarget.value === 'ai-cli' ? 'prompt' : 'command', text);
    composerText.value = '';
  } finally {
    sending.value = false;
  }
}

onMounted(() => {
  loadActivity();
  loadSensors();
  loadAntigravityStatus();
});

defineExpose({
  loadActivity,
  loadSensors
});
</script>
