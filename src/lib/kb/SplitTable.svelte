<script lang="ts">
  import reports from '#lib/data/reports-4471.json';
  import notes from '#lib/data/desk-notes.json';
  import { causeOf, groupByCause, readAs, ticketCause, uniqueById, type CauseGroup, type Report } from '#lib/kb/causes';
  import { tenantOf } from '#lib/kb/locales';

  // What one merged ticket really holds: one row per cause, counted from the export.
  // `tickets` links a cause to the ticket that now carries it (cause → ticket URL).
  let { ticket, tickets = {} }: { ticket: number; tickets?: Record<string, string> } = $props();

  const exported = $derived(reports as Report[]);
  const merged = $derived(uniqueById(exported).filter((r) => r.mergedInto === ticket));
  const groups = $derived(groupByCause(merged, tenantOf));
  const owner = $derived(ticketCause(groups, ticket));

  const tally = (values: string[]) =>
    values.reduce<Record<string, number>>((n, v) => ({ ...n, [v]: (n[v] ?? 0) + 1 }), {});
  const show = (n: Record<string, number>) =>
    Object.entries(n)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k} ×${v}`)
      .join(' · ');
  const tags = (g: CauseGroup) => show(g.taggedAs);
  const channels = (g: CauseGroup) => show(tally(g.reports.map((r) => r.channel)));
  const share = (g: CauseGroup) => Math.round((g.reports.length / merged.length) * 100);
  const disagreed = $derived(
    merged.filter((r) => (causeOf(r, tenantOf(r)) ?? 'unplaced') !== r.meta.intakeTag).length,
  );
</script>

<p class="sum">
  <strong>{exported.length}</strong> rows exported · <strong>{merged.length}</strong> unique reports merged into
  #{ticket} · <strong>{groups.length}</strong>{groups.length === 1 ? ' cause' : ' causes'}
</p>

<table>
  <thead>
    <tr>
      <th>cause</th>
      <th>reports</th>
      <th>share</th>
      <th>tagged as</th>
      <th>tenants</th>
      <th>channels</th>
      <th>seen</th>
      <th>ticket</th>
    </tr>
  </thead>
  <tbody>
    {#each groups as g (g.cause)}
      <tr>
        <td><code>{g.cause}</code></td>
        <td><strong>{g.reports.length}</strong></td>
        <td>{share(g)}%</td>
        <td class="tags">{tags(g)}</td>
        <td>{g.tenants}</td>
        <td>{channels(g)}</td>
        <td>{g.firstSeen} → {g.lastSeen}</td>
        <td class="ticket">
          {#if tickets[g.cause]}
            <a href={tickets[g.cause]}>ticket for <code>{g.cause}</code> — {g.reports.length} reports</a>
          {:else if g.cause === owner}
            #{ticket}
          {:else}
            no ticket of its own
          {/if}
        </td>
      </tr>
    {/each}
  </tbody>
</table>

{#each groups as g (g.cause)}
  {@const moved = readAs(g, notes.oneDayMove)}
  {#if moved}
    <p class="note">{moved} reports read as a one-day move; filed under <code>{g.cause}</code> by tenant.</p>
  {/if}
{/each}

<p class="note">
  {disagreed} of {merged.length} reports were tagged by intake as the other cause. The tag is a guess made from
  the reporter's browser; the cause is what <code>causeOf</code> gives from the tenant's locale, form and channel.
  Each report id is counted once.
</p>

<style>
  .sum { font-size: 1.1rem; }
  .tags { color: var(--muted); font-size: 0.85em; }
  .note { color: var(--muted); font-size: 0.85em; }
  .ticket { font-weight: 600; }
</style>
