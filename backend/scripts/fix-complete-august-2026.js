/**
 * fix-complete-august-2026.js
 * Restores Round 17 results for the August 2026 competition and marks it completed.
 *
 * Usage:
 *   node backend/scripts/fix-complete-august-2026.js --dry-run
 *   node backend/scripts/fix-complete-august-2026.js
 */

require('../config/env');
const { supabaseAdmin } = require('../config/supabase');
const { computeStandings } = require('../services/standingsService');

const COMPETITION_ID = '4eb44a7b-2dc2-45d0-bf35-b914bd02e331'; // August 2026

const MATCH_UPDATES = [
  {
    matchId: '21db3ee7-e219-40c9-b7b6-7df7c953b417',
    playerA: 'infamosnuel',
    playerB: 'itzfleeky',
    winner: 'b',
    isAbsent: true,
    absenceSide: 'a',
    isBothAbsent: false,
    reason: 'Round 17: itzfleeky won by walkover (infamosnuel absent)',
  },
  {
    matchId: '569ac987-fa26-4347-b587-82fdc88743ae',
    playerA: 'goatstein',
    playerB: 'Kaymoney12345',
    winner: 'b',
    isAbsent: false,
    absenceSide: null,
    isBothAbsent: false,
    reason: 'Round 17: Kaymoney12345 won',
  },
  {
    matchId: '81f28571-b5e0-4406-ba50-d4d4f8f017f5',
    playerA: 'blank_knight',
    playerB: 'Precious_Ajao',
    winner: null,
    isAbsent: true,
    absenceSide: null,
    isBothAbsent: true,
    reason: 'Round 17: both players absent (blank_knight and Precious_Ajao)',
  },
  {
    matchId: '8d67346a-5ab2-47be-8e0d-f98d826483b1',
    playerA: 'Ghostrhyderv2',
    playerB: 'Mr_ZiG',
    winner: 'a',
    isAbsent: false,
    absenceSide: null,
    isBothAbsent: false,
    reason: 'Round 17: Ghostrhyderv2 won',
  },
  {
    matchId: 'e8451c1c-4f75-4785-998d-d631953a12c7',
    playerA: 'Fidelis99',
    playerB: 'Mrfreddd1',
    winner: 'a',
    isAbsent: false,
    absenceSide: null,
    isBothAbsent: false,
    reason: 'Round 17: Fidelis99 won',
  },
];

const ALREADY_COMPLETED = [
  { matchId: '17afff69-5c80-40fd-9d67-4dc8a807b8b4', playerA: 'EUK2026', playerB: 'Neptuneninjah', expectedWinner: 'b' },
  { matchId: '40875187-adb1-4535-b033-15b280c5ce82', playerA: 'afangMonster', playerB: 'Aida001', expectedWinner: 'a' },
  { matchId: '99bd1728-8892-4ff8-bc05-e22aabad58cb', playerA: 'Grandmonsieur', playerB: 'J13IN', expectedWinner: 'a' },
  { matchId: 'edba6c90-9fad-44c1-a96e-e1f1f167bceb', playerA: 'Berr7Wa7ne', playerB: 'Yusfaith01', expectedWinner: 'a' },
];

const now = new Date().toISOString();
const isDryRun = process.argv.includes('--dry-run');

async function run() {
  console.log(`[INFO] Fix August 2026 Round 17 (dry-run: ${isDryRun})`);
  console.log(`[INFO] Competition ID: ${COMPETITION_ID}`);

  // 1. Fetch competition
  const { data: competition, error: compErr } = await supabaseAdmin
    .from('competitions')
    .select('*')
    .eq('id', COMPETITION_ID)
    .single();

  if (compErr || !competition) {
    console.error('[ERROR] Competition not found:', compErr?.message || 'not found');
    process.exit(1);
  }

  console.log(`[COMPETITION] ${competition.name} | status: ${competition.competition_status} | round: ${competition.current_round}/${competition.rounds}`);

  if (competition.competition_status === 'completed') {
    console.log('[SKIP] Competition is already completed. Exiting.');
    process.exit(0);
  }

  if (competition.competition_status !== 'active') {
    console.error(`[ERROR] Competition status is "${competition.competition_status}", expected "active".`);
    process.exit(1);
  }

  // 2. Verify already-completed matches haven't been changed
  console.log('\n[VERIFY] Checking already-completed matches...');
  for (const expected of ALREADY_COMPLETED) {
    const { data: m } = await supabaseAdmin
      .from('matches')
      .select('match_status, result_winner, player_a_id, player_b_id')
      .eq('id', expected.matchId)
      .single();

    if (!m) {
      console.error(`[ERROR] Match ${expected.matchId} not found`);
      process.exit(1);
    }

    const { data: pa } = await supabaseAdmin.from('users').select('chess_com_username').eq('id', m.player_a_id).single();
    const { data: pb } = await supabaseAdmin.from('users').select('chess_com_username').eq('id', m.player_b_id).single();

    if (pa.chess_com_username !== expected.playerA || pb.chess_com_username !== expected.playerB) {
      console.error(`[ERROR] Match ${expected.matchId} players don't match expected pairing`);
      process.exit(1);
    }

    if (m.match_status !== 'completed' || m.result_winner !== expected.expectedWinner) {
      console.error(`[ERROR] Match ${expected.matchId} status/winner changed: expected ${expected.expectedWinner}, got ${m.result_winner}`);
      process.exit(1);
    }

    console.log(`  ✅ ${expected.playerA} vs ${expected.playerB} — winner ${expected.expectedWinner} (unchanged)`);
  }

  // 3. Update pending matches
  console.log('\n[UPDATE] Updating pending Round 17 matches...');
  for (const upd of MATCH_UPDATES) {
    const { data: m, error: mErr } = await supabaseAdmin
      .from('matches')
      .select('match_status, result_winner, player_a_id, player_b_id')
      .eq('id', upd.matchId)
      .single();

    if (mErr || !m) {
      console.error(`[ERROR] Failed to fetch match ${upd.matchId}:`, mErr?.message);
      process.exit(1);
    }

    if (m.match_status !== 'pending') {
      console.log(`  ⚠️  ${upd.playerA} vs ${upd.playerB} already ${m.match_status}, skipping`);
      continue;
    }

    const { data: pa } = await supabaseAdmin.from('users').select('chess_com_username').eq('id', m.player_a_id).single();
    const { data: pb } = await supabaseAdmin.from('users').select('chess_com_username').eq('id', m.player_b_id).single();

    if (pa.chess_com_username !== upd.playerA || pb.chess_com_username !== upd.playerB) {
      console.error(`[ERROR] Match ${upd.matchId} players don't match expected: ${pa.chess_com_username} vs ${pb.chess_com_username}`);
      process.exit(1);
    }

    const updatePayload = {
      match_status: 'completed',
      result_winner: upd.winner,
      result_source: 'manual',
      forced: true,
      force_reason: upd.reason,
      forced_at: now,
      is_absent: upd.isAbsent,
      absence_side: upd.absenceSide,
      is_both_absent: upd.isBothAbsent,
    };

    if (!isDryRun) {
      const { error: upErr } = await supabaseAdmin
        .from('matches')
        .update(updatePayload)
        .eq('id', upd.matchId);

      if (upErr) {
        console.error(`[ERROR] Failed to update match ${upd.matchId}:`, upErr.message);
        process.exit(1);
      }
    }

    let resultText;
    if (upd.isBothAbsent) {
      resultText = 'BOTH ABSENT';
    } else if (upd.isAbsent) {
      const absentPlayer = upd.absenceSide === 'a' ? upd.playerA : upd.playerB;
      const winnerPlayer = upd.winner === 'a' ? upd.playerA : upd.playerB;
      resultText = `${winnerPlayer} wins by walkover (${absentPlayer} absent)`;
    } else {
      const winnerPlayer = upd.winner === 'a' ? upd.playerA : upd.playerB;
      resultText = `${winnerPlayer} wins`;
    }
    console.log(`  ✅ ${upd.playerA} vs ${upd.playerB} — ${resultText}`);
  }

  // 4. Recompute participant standings from all matches
  console.log('\n[RECOMPUTE] Recalculating participant standings...');
  const { data: participants, error: partErr } = await supabaseAdmin
    .from('competition_participants')
    .select('*, user:users(*)')
    .eq('competition_id', COMPETITION_ID);

  if (partErr || !participants) {
    console.error('[ERROR] Failed to fetch participants:', partErr?.message);
    process.exit(1);
  }

  const { data: allMatches, error: matchErr } = await supabaseAdmin
    .from('matches')
    .select('*')
    .eq('competition_id', COMPETITION_ID);

  if (matchErr || !allMatches) {
    console.error('[ERROR] Failed to fetch matches:', matchErr?.message);
    process.exit(1);
  }

  const standings = computeStandings(participants, allMatches, {
    tournamentType: competition.tournament_type,
  });

  if (!isDryRun) {
    for (const standing of standings) {
      const { error: upErr } = await supabaseAdmin
        .from('competition_participants')
        .update({
          score: standing.score,
          wins: standing.wins,
          draws: standing.draws,
          losses: standing.losses,
          absences: standing.absences || 0,
        })
        .eq('id', standing.participant_id || standing.id);

      if (upErr) {
        console.error(`[ERROR] Failed to update participant ${standing.user_id}:`, upErr.message);
      }
    }
    console.log(`  ✅ Updated ${standings.length} participant rows`);
  } else {
    console.log(`  [DRY RUN] Would update ${standings.length} participant rows`);
    for (const s of standings) {
      console.log(`    ${s.user_id?.slice(0, 8)}... score=${s.score} wins=${s.wins} losses=${s.losses} absences=${s.absences || 0}`);
    }
  }

  // 5. Mark competition completed
  console.log('\n[COMPLETE] Marking competition as completed...');
  if (!isDryRun) {
    const { error: compUpdErr } = await supabaseAdmin
      .from('competitions')
      .update({
        competition_status: 'completed',
        end_date: now,
      })
      .eq('id', COMPETITION_ID);

    if (compUpdErr) {
      console.error('[ERROR] Failed to complete competition:', compUpdErr.message);
      process.exit(1);
    }
    console.log('  ✅ Competition status set to "completed"');
  } else {
    console.log('  [DRY RUN] Would set competition_status = "completed"');
  }

  // 6. Audit log
  console.log('\n[AUDIT] Writing audit log...');
  if (!isDryRun) {
    const { data: adminUser } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('role', 'admin')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (adminUser) {
      await supabaseAdmin.from('admin_logs').insert({
        admin_id: adminUser.id,
        action: 'competition_completed',
        entity_type: 'competition',
        entity_id: COMPETITION_ID,
        old_value: { competition_status: 'active' },
        new_value: {
          competition_status: 'completed',
          end_date: now,
          round_17_restored: MATCH_UPDATES.map((u) => ({
            match_id: u.matchId,
            winner: u.winner,
            is_absent: u.isAbsent,
            absence_side: u.absenceSide,
            is_both_absent: u.isBothAbsent,
            reason: u.reason,
          })),
        },
      });
      console.log('  ✅ Audit log written');
    } else {
      console.log('  ⚠️  No admin user found — audit log skipped');
    }
  } else {
    console.log('  [DRY RUN] Would write audit log');
  }

  console.log('\n[DONE] August 2026 competition is now completed.');
}

run().catch((err) => {
  console.error('[FATAL]', err.message);
  process.exit(1);
});